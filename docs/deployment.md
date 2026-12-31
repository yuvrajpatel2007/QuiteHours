# QuiteHours Deployment Guide

## 1. Database & Auth (Supabase)

1. Create a production Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
3. In **Authentication -> URL Configuration**, add your production website URL to **Site URL** and **Redirect URLs**.

## 2. Backend API (Render / Railway / Fly.io)

1. Deploy `backend/` as a Node.js web service (or build from monorepo root):
   - Build command: `npm install && npm run build`
   - Start command: `npm run start --workspace=backend`
2. Set environment variables (`PORT`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GOOGLE_PLACES_API_KEY`).
3. Ensure `CORS_ORIGIN` matches your production website domain (`https://yourdomain.com`).

## 3. Website (Vercel)

1. Import the repository in Vercel and set the root directory to `apps/website`.
2. Set public environment variables:
   - `NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Never add `GEMINI_API_KEY`, `GOOGLE_PLACES_API_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` to Vercel's `NEXT_PUBLIC_*` variables.

## 4. Android Application (Expo EAS)

1. Install EAS CLI: `npm install -g eas-cli`
2. Inside `apps/android`, configure `eas build:configure`.
3. Set `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in EAS Secrets.
4. Build an Android APK for testing or AAB for Google Play:
   ```powershell
   eas build --platform android
   ```
