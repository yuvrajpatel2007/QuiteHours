-- ============================================================================
-- QuiteHours Initial Database Schema (Supabase / PostgreSQL)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  phone_number text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. USER PREFERENCES
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_quietness text not null default 'peaceful'
    check (preferred_quietness in ('very_quiet', 'peaceful', 'moderate', 'lively')),
  preferred_activities text[] not null default '{}',
  theme text not null default 'system'
    check (theme in ('light', 'dark', 'system')),
  background_effects boolean not null default true,
  privacy_public_reports boolean not null default true,
  notifications_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 3. PLACE REFERENCES (caches lightweight metadata for real Google Place IDs)
create table if not exists public.place_references (
  google_place_id text primary key,
  name text not null,
  formatted_address text not null default '',
  category text not null default 'other',
  lat double precision,
  lng double precision,
  google_maps_uri text,
  last_synced_at timestamptz not null default now()
);

-- 4. FAVOURITES
create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  google_place_id text not null,
  place_name text not null,
  place_address text not null default '',
  category text not null default 'other',
  photo_url text,
  google_maps_uri text,
  created_at timestamptz not null default now(),
  unique (user_id, google_place_id)
);

-- 5. QUIETNESS REPORTS (community-submitted feedback, never synthetic noise data)
create table if not exists public.quietness_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  google_place_id text not null,
  place_name text,
  quietness_level text not null
    check (quietness_level in ('very_quiet', 'peaceful', 'moderate', 'lively')),
  activity_type text not null
    check (activity_type in (
      'studying', 'working', 'reading', 'relaxing', 'alone_time',
      'meeting_friends', 'dating', 'family_outings', 'nature_walks'
    )),
  time_period text not null
    check (time_period in ('morning', 'afternoon', 'evening', 'night')),
  report_text text not null check (char_length(report_text) between 5 and 600),
  reported_at timestamptz not null default now()
);

-- 6. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_favourites_user_id
  on public.favourites (user_id, created_at desc);

create index if not exists idx_quietness_reports_place
  on public.quietness_reports (google_place_id, reported_at desc);

create index if not exists idx_quietness_reports_user
  on public.quietness_reports (user_id, reported_at desc);

create index if not exists idx_notifications_user
  on public.notifications (user_id, created_at desc);

-- UPDATED_AT TRIGGER
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_preferences_updated_at on public.user_preferences;
create trigger trg_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- AUTO-CREATE PROFILE & PREFERENCES ON SIGNUP    
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.place_references enable row level security;
alter table public.favourites enable row level security;
alter table public.quietness_reports enable row level security;
alter table public.notifications enable row level security;

-- Profiles: users can view and update only their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- User Preferences: users can view and manage only their own preferences
create policy "Users can view own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Place References: publicly readable
create policy "Place references are publicly readable"
  on public.place_references for select
  using (true);

create policy "Authenticated users can upsert place references"
  on public.place_references for insert
  to authenticated
  with check (true);

-- Favourites: private to each user
create policy "Users can view own favourites"
  on public.favourites for select
  using (auth.uid() = user_id);

create policy "Users can add own favourites"
  on public.favourites for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own favourites"
  on public.favourites for delete
  using (auth.uid() = user_id);

-- Quietness Reports:
-- Publicly readable when author allows public reports, or always readable by the author
create policy "Public or own quietness reports are readable"
  on public.quietness_reports for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.user_preferences up
      where up.user_id = quietness_reports.user_id
        and up.privacy_public_reports = true
    )
  );

create policy "Users can create own quietness reports"
  on public.quietness_reports for insert
  with check (auth.uid() = user_id);

create policy "Users can update own quietness reports"
  on public.quietness_reports for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own quietness reports"
  on public.quietness_reports for delete
  using (auth.uid() = user_id);

-- Notifications: private to each user
create policy "Users can view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- STORAGE BUCKET FOR PROFILE AVATARS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
