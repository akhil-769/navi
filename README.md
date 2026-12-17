# NaVi – Listening Beyond Words

A calm, supportive AI companion app (Android-first), built with Expo, TypeScript and Expo Router.
NaVi is a supportive companion, **not** a therapist, doctor or medical service.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 1 | Project setup, design system, navigation, all screen layouts | ✅ Done |
| 2 | Supabase auth, database migrations, onboarding & profiles saved, Row Level Security | ✅ Done |
| 3 | Mood check-ins, Happy Meter, daily activities with saved completion | ✅ Done |
| 4 | Secure AI chat (Edge Function), saved conversations | Next |
| 5 | Reminders, profile editing, account deletion, privacy & safety | |
| 6 | Real-device testing, fixes, Android APK | |

> Accounts, profiles, mood check-ins and daily activities are saved in Supabase. Activity ticks also
> work offline and sync later. AI chat arrives in Phase 4; until then it shows a clear "not connected yet"
> message instead of fake replies.

## Set up Supabase (free, one time, about 10 minutes)

1. **Create a project.** Sign in at [supabase.com](https://supabase.com), click **New project**, give it a
   name (e.g. `navi`), choose a strong database password (save it somewhere safe, you won't put it in
   the app), and pick the region closest to your users. Wait until the project is ready.
2. **Create the tables.** In your project open **SQL Editor** → **New query**. Open the file
   `supabase/migrations/20261217000000_initial_schema.sql` from this project, copy everything, paste it
   into the editor and click **Run**. You should see "Success. No rows returned".
3. **Turn off email confirmation while testing** (optional but easier): **Authentication** →
   **Sign In / Providers** → **Email** → switch off **Confirm email** → **Save**.
   Switch it back on before you release the app to real users.
4. **Connect the app.** Copy `.env.example` to a new file named `.env` in the project folder. Then:
   - `EXPO_PUBLIC_SUPABASE_URL`: **Project Settings** → **Data API** → *Project URL*
     (looks like `https://abcd1234.supabase.co`).
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: **Project Settings** → **API Keys** → the
     **publishable** key (starts with `sb_publishable_`). Older projects show an **anon public** key
     instead; that works too.
5. **Restart the app** with `npx expo start --clear` (the `--clear` makes Expo pick up the new `.env`).

If you see an "Almost there" screen, step 4 or 5 is not done yet.

**Never** put the `secret` / `service_role` key or the database password in `.env` or anywhere in the app.

## Run it on your Android phone (Windows)

1. Install [Node.js LTS](https://nodejs.org/).
2. Install **Expo Go** from the Google Play Store on your phone.
3. In PowerShell, inside this folder:

   ```bash
   npm install
   ```

   ```bash
   npx expo start
   ```

4. Scan the QR code with Expo Go (your phone and PC must be on the same Wi-Fi).
   If it can't connect, try `npx expo start --tunnel`.

## Useful commands

```bash
npm run typecheck   # TypeScript check
```

```bash
npm run lint        # Lint
```

## Project structure

```
src/
  app/            Screens (Expo Router: every file is a route)
    _layout.tsx   Root layout + route guards (signed out / onboarding / main app)
    index.tsx     Welcome
    sign-in.tsx, sign-up.tsx, onboarding.tsx
    (tabs)/       Home, Companion, Mood, Activities, Profile
    privacy.tsx, about.tsx, crisis-support.tsx
  components/     Reusable UI (buttons, cards, chat bubble, mood picker, Happy Meter…)
  constants/      theme.ts (colours/typography), config.ts, content, activities, crisis resources
  hooks/          React hooks
  lib/            Logic and helpers (Supabase client, secure session storage, errors, dates, mood stats…)
  providers/      Shared state: session (Supabase Auth + profile), mood entries, daily activities
  services/       Database calls (profiles, reminders, mood entries, activities)
  types/          Shared TypeScript types
supabase/
  migrations/     Database tables, Row Level Security policies and privileges
scripts/db-tests/ Local security tests for the database rules
```

## Configuration

- **Theme:** change colours, fonts and spacing in `src/constants/theme.ts`.
- **Crisis resources:** add *verified* helplines for your region in `src/constants/crisis.ts`.
  Do not guess phone numbers.
- **Environment:** copy `.env.example` to `.env`. Only public values go there.
  AI keys and the Supabase service-role key are **never** put in the app; they live in Supabase secrets.
