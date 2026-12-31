'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, MessageSquare, ShieldCheck, Trash2, User } from 'lucide-react';
import {
  ACTIVITIES,
  QUIETNESS_LEVELS,
  type FavouritePlace,
  type QuietnessReport,
  type UserPreferences,
  type UserProfile,
} from '@quitehours/shared';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';

export default function ProfilePage() {
  const { user, authLoading } = useApp();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [favourites, setFavourites] = useState<FavouritePlace[]>([]);
  const [reports, setReports] = useState<QuietnessReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    Promise.all([
      apiClient.getProfile(),
      apiClient.getFavourites(),
      apiClient.getMyReports(),
    ])
      .then(([profRes, favRes, repRes]) => {
        setProfile(profRes.profile);
        setPreferences(profRes.preferences);
        setFavourites(favRes.favourites);
        setReports(repRes.reports);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  async function handleDeleteReport(id: string) {
    try {
      await apiClient.deleteQuietnessReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch {
      alert('Could not delete report.');
    }
  }

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#5A6660]">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-forest dark:text-[#F2F4F1]">
          Sign in to view your Profile
        </h1>
        <p className="text-sm text-[#5A6660] dark:text-[#A8B5AE]">
          Save your favourite quiet places, manage activity preferences, and track
          your community quietness reports.
        </p>
        <Link
          href="/auth"
          className="inline-block rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-hover"
        >
          Sign In / Create Account
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      {/* Profile Header */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E2DFD7] bg-white p-6 dark:border-[#2D3A33] dark:bg-[#19211D] sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt="Profile avatar"
              className="h-16 w-16 rounded-full object-cover border border-[#E2DFD7]"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-soft/50 text-forest dark:bg-[#25332B] dark:text-[#52B788]">
              <User className="h-7 w-7" />
            </div>
          )}
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold">
              {profile?.fullName || 'QuiteHours Explorer'}
            </h1>
            <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
              @{profile?.username || 'username_not_set'} · {profile?.email || user.email}
            </p>
            {profile?.phoneNumber && (
              <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
                {profile.phoneNumber}
              </p>
            )}
          </div>
        </div>

        <Link
          href="/settings"
          className="rounded-xl border border-forest px-4 py-2 text-xs font-semibold text-forest hover:bg-sage-soft/30 dark:border-[#52B788] dark:text-[#52B788]"
        >
          Edit Profile &amp; Settings
        </Link>
      </section>

      {/* Activity & Quietness Preferences */}
      <section className="rounded-2xl border border-[#E2DFD7] bg-white p-6 dark:border-[#2D3A33] dark:bg-[#19211D]">
        <h2 className="text-base font-semibold text-forest dark:text-[#52B788]">
          Your Preferences
        </h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-forest px-3 py-1 font-medium text-white">
            Preferred Quietness:{' '}
            {QUIETNESS_LEVELS[preferences?.preferredQuietness ?? 'peaceful'].label}
          </span>
          {(preferences?.preferredActivities ?? []).map((act) => (
            <span
              key={act}
              className="rounded-full bg-cream-muted px-3 py-1 dark:bg-[#212B26]"
            >
              {ACTIVITIES[act]?.label ?? act}
            </span>
          ))}
        </div>
      </section>

      {/* Saved Places */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-forest dark:text-[#F2F4F1]">
          <Heart className="h-5 w-5 text-[#B4433A]" />
          Saved Places ({favourites.length})
        </h2>
        {favourites.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#E2DFD7] p-6 text-sm text-[#5A6660] dark:border-[#2D3A33]">
            You have not saved any places yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {favourites.map((fav) => (
              <Link
                key={fav.id}
                href={`/places/${encodeURIComponent(fav.googlePlaceId)}`}
                className="rounded-2xl border border-[#E2DFD7] bg-white p-4 hover:shadow-sm dark:border-[#2D3A33] dark:bg-[#19211D]"
              >
                <p className="font-semibold">{fav.placeName}</p>
                <p className="mt-1 text-xs text-[#5A6660] dark:text-[#A8B5AE]">
                  {fav.placeAddress}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Community Reports */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-forest dark:text-[#F2F4F1]">
          <MessageSquare className="h-5 w-5 text-forest dark:text-[#52B788]" />
          Your Community Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#E2DFD7] p-6 text-sm text-[#5A6660] dark:border-[#2D3A33]">
            You haven&apos;t submitted any quietness reports yet.
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2DFD7] bg-white p-4 dark:border-[#2D3A33] dark:bg-[#19211D]"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">
                    {rep.placeName || rep.googlePlaceId}
                  </p>
                  <p className="text-xs text-forest dark:text-[#52B788]">
                    {QUIETNESS_LEVELS[rep.quietnessLevel].label} ·{' '}
                    <span className="capitalize">{rep.timePeriod}</span>
                  </p>
                  <p className="text-xs text-[#5A6660] dark:text-[#A8B5AE]">
                    {rep.reportText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteReport(rep.id)}
                  aria-label="Delete report"
                  className="rounded-lg p-2 text-[#B4433A] hover:bg-[#B4433A]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Community Guidelines */}
      <section className="rounded-2xl border border-[#E2DFD7] bg-cream-muted p-5 text-xs text-[#5A6660] dark:border-[#2D3A33] dark:bg-[#212B26] dark:text-[#A8B5AE]">
        <p className="flex items-center gap-1.5 font-semibold text-forest dark:text-[#52B788]">
          <ShieldCheck className="h-4 w-4" />
          Community Quietness Guidelines
        </p>
        <p className="mt-1 leading-relaxed">
          Share honest, respectful observations about noise levels and time of day.
          Quietness scores represent community feedback, not certified decibel readings.
        </p>
      </section>
    </div>
  );
}
