# QuiteHours

> **Discover Places. Find Your Peace. Enjoy Your Time.**

QuiteHours is a full-stack place-discovery platform with a responsive **Next.js Website**, a **React Native (Expo) Android App**, a shared **Express.js Backend**, **Supabase** (PostgreSQL + Auth + Storage + RLS), **Google Places API (New)** integration, and **Google Gemini AI** natural-language search.

---

## Project Structure

```text
quitehours/
  apps/
    website/          # Next.js + React + TypeScript + Tailwind CSS
    android/          # React Native + Expo + TypeScript
  backend/            # Node.js + Express.js REST API
  packages/
    shared/           # Shared types, quietness logic, geo utils, theme tokens
    validation/       # Zod validation schemas
    api-client/       # Typed REST client for website & Android
  supabase/
    migrations/       # PostgreSQL schema & Row Level Security policies
  docs/
    deployment.md     # Production deployment guide
  .env.example        # Placeholder environment variables
```

---

## Prerequisites

1. **Node.js 20 LTS or newer**: Download from https://nodejs.org/ or run in PowerShell:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
2. **Supabase Account** (free tier): https://supabase.com/
3. **Google Gemini API Key** (for AI natural language search & review summaries): https://aistudio.google.com/
4. **Google Cloud Project with Places API (New)** *(requires Google Cloud billing enabled when you are ready for live place results)*

---

## Step-by-Step Local Setup

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```powershell
Copy-Item .env.example .env
```

Fill in:
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (keep on backend only!)
- `GOOGLE_PLACES_API_KEY` (leave blank if Google Maps Platform billing is not yet enabled — the app will run in safe setup mode without fake results)

### 2. Set Up Supabase Database

1. Open your Supabase project -> **SQL Editor**.
2. Paste the contents of `supabase/migrations/001_initial_schema.sql` and click **Run**.

### 3. Install Dependencies & Build Shared Packages

```powershell
npm install
npm run build
```

### 4. Run Tests

```powershell
npm test
```

### 5. Start the Applications

Open separate terminals in the project root:

- **Backend API** (`http://localhost:4000`):
  ```powershell
  npm run dev:backend
  ```
- **Website** (`http://localhost:3000`):
  ```powershell
  npm run dev:website
  ```
- **Android App (Expo)**:
  ```powershell
  npm run dev:android
  ```
