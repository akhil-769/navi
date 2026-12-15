# NaVi – Listening Beyond Words

A calm, supportive AI companion app (Android-first), built with Expo, TypeScript and Expo Router.
NaVi is a supportive companion, **not** a therapist, doctor or medical service.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 1 | Project setup, design system, navigation, all screen layouts | ✅ Done |
| 2 | Supabase auth, database migrations, onboarding & profiles saved, Row Level Security | Next |
| 3 | Mood check-ins, Happy Meter, daily activities with saved completion | |
| 4 | Secure AI chat (Edge Function), saved conversations | |
| 5 | Reminders, profile editing, account deletion, privacy & safety | |
| 6 | Real-device testing, fixes, Android APK | |

> **Phase 1 runs in preview mode.** Sign-up and onboarding work, but nothing is saved yet:
> closing the app signs you out. Mood saving and AI chat show a clear "not connected yet"
> message instead of fake results.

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
  lib/            Pure logic (dates, mood stats, activity picking, validation)
  providers/      Session state
  types/          Shared TypeScript types
```

## Configuration

- **Theme:** change colours, fonts and spacing in `src/constants/theme.ts`.
- **Crisis resources:** add *verified* helplines for your region in `src/constants/crisis.ts`.
  Do not guess phone numbers.
- **Environment:** copy `.env.example` to `.env` (used from Phase 2). Only public values go there.
  AI keys and the Supabase service-role key are **never** put in the app; they live in Supabase secrets.
