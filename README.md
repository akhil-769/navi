# NaVi – Listening Beyond Words

A calm, supportive AI companion app (Android-first), built with Expo, TypeScript and Expo Router.
NaVi is a supportive companion, **not** a therapist, doctor or medical service.

## Quick start: one command (recommended)

This sets up everything (free) and builds the Android APK. You only sign in and answer a few
questions; the script does the rest and checks every step.

1. Install [Node.js LTS](https://nodejs.org/) on your PC.
2. Unzip the project, open the `navi` folder, and open **Command Prompt** there
   (type `cmd` in the folder's address bar and press Enter).
3. Run:

   ```bash
   npm install
   ```

   ```bash
   npm run setup
   ```

It will ask you to sign in to:
- **Supabase** (your free backend). It can create the project for you, create the tables and privacy
  rules, deploy the two server functions and fetch the public key, with no copy-pasting.
- **Groq** (free AI for the chat). You create a key and paste it once; it is stored only as a Supabase
  secret, never in the app or on your PC. You can skip this and add it later.
- **Expo** (free), to build the APK on Expo's servers. At the end you get a link to install it.

If anything stops halfway, just run `npm run setup` again; finished steps are detected.
If PowerShell says "running scripts is disabled", use Command Prompt instead (step 2).

The sections below explain the same steps if you prefer to do them by hand.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 1 | Project setup, design system, navigation, all screen layouts | ✅ Done |
| 2 | Supabase auth, database migrations, onboarding & profiles saved, Row Level Security | ✅ Done |
| 3 | Mood check-ins, Happy Meter, daily activities with saved completion | ✅ Done |
| 4 | Secure AI chat (Edge Function), saved conversations | ✅ Done |
| 5 | Reminders, profile editing, account deletion, privacy & safety | ✅ Done |
| 6 | App icon & splash, chat polish, APK build setup, real-device checklist | ✅ Done (phone testing: see TESTING.md) |
| 7 | Calm, human feel: Happy Meter words, 5 support styles, simpler Home with Today's Growth and a weekly reflection in words, 🌱 morning and 🌙 evening reminders, a companion that talks less and listens more | ✅ Done |
| 8 | Fuller (optional) onboarding for 8 occupations, personal goals, daily wellness check (energy, sleep, stress, yesterday's step, a daily question), steps tailored to goals, a companion that knows your background | ✅ Done |
| 9 | Memory of small, everyday things (shown under replies; view, edit, delete, forget all or switch off; sensitive topics never stored) and a monthly 🌿 Memory Lane | ✅ Done |
| 10 | 🎤 Talk out loud: hands-free voice conversation using the phone's own speech recognition and voice; the voice is calm, softer when you are low, slower when stressed, a little brighter when happy; Indian languages | ✅ Done (needs the installed APK; Expo Go can't listen) |
| 11 | 🎨 New lavender-and-peach look with gentle animations (drifting background, fading messages, a breathing avatar; all still when "reduce motion" is on); a warmer, funnier companion that keeps the conversation going; one-tap chat games (jokes, Would You Rather, 20 Questions, quiz, story, happy memories, breathing); 🫧 calm toys; Enter sends on a computer | ✅ Done |
| 12 | 😂 Joke of the Day on Home, written for you; humour setting (gentle, witty, dark & sarcastic, always with limits); jokes, examples and film references (Telugu cinema, Marvel, DC, Hollywood) drawn from your interests; deeper follow-up questions; 📊 weekly reflection written from your week (and your chats, if memory is on); 🫧 calm toys: Zen Sand Garden, Breathing Bubble, Bubble Wrap, Fidget Spinner | ✅ Done |
| 13 | 🧭 Companion understands people of every adult age (18–24, 25–39, 40–59, 60+) and occupation, guided by research on what helps (see [docs/RESEARCH.md](docs/RESEARCH.md)); chat starters, daily steps and jokes that fit each life stage; patient, clear replies for older adults; friendlier, more jovial voice with stronger listening; new 💞 Caring Partner style (warm, never romantic) | ✅ Done |
| 14 | 🗣️ Telugu-first personality (Telugu script, Tenglish, Telangana slang, Hyderabadi Dakhni, Hindi) with human-tone rules and 66 retrieved dataset examples with tone settings (script, slang, roasting, mild swearing), situation-aware examples, no repeated openings, inside jokes in memory; 🎙️ voice typing in chat; 🫶 consented voice mood check-in (on-phone baseline, one gentle question a day, you choose and confirm, optional history); before/after evaluation script. See [docs/PERSONALITY.md](docs/PERSONALITY.md) | ✅ Done |
| 15 | 🌿 New look in warm cream and sage, one typeface for Telugu and English, and a full landing page on the website built with [Magic UI](https://github.com/magicuidesign/magicui) components (MIT). The page is web only: `src/components/site`, styled with Tailwind; the phone app keeps its own welcome screen | ✅ Done |
| 16 | The NaVi logo everywhere (vector originals in `assets/brand`), colours taken from it, a website that opens on the two-hands artwork, one rounded typeface for Telugu and English (Baloo Tammudu 2) with handwriting for unspoken thoughts (Kalam). Logging out now permanently deletes the chats from that login | ✅ Done |

> Accounts, profiles, mood check-ins, daily activities and AI conversations are saved in Supabase.
> Activity ticks also work offline and sync later. Morning and evening reminders are scheduled on the phone, and
> "Delete account" permanently removes the account and all its data on the server.

## Set up Supabase (free, one time, about 10 minutes)

1. **Create a project.** Sign in at [supabase.com](https://supabase.com), click **New project**, give it a
   name (e.g. `navi`), choose a strong database password (save it somewhere safe, you won't put it in
   the app), and pick the region closest to your users. Wait until the project is ready.
2. **Create the tables.** In your project open **SQL Editor** → **New query**. Open the file
   `supabase/migrations/20261217000000_initial_schema.sql` from this project, copy everything, paste it
   into the editor and click **Run**. You should see "Success. No rows returned".
   Then do the same with `supabase/migrations/20261217120000_companion_preferences.sql` (adds the
   companion's name and style). Always run the files in date order; each one only once.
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

## Set up the AI companion (free, one time)

The app never talks to the AI directly. It calls a small server function, `companion-chat`, that runs on
Supabase and keeps your AI key secret. It works with any **OpenAI-compatible** provider.

### 1. Get a free AI key

**Recommended: Groq** (free tier; per its data page, requests aren't retained by default).
Create an account at [console.groq.com](https://console.groq.com) → **API Keys** → **Create API key**. Copy it.
- `AI_BASE_URL` = `https://api.groq.com/openai/v1`
- `AI_MODEL` = a model ID from Groq's **Models** page that is available on the free plan
  (for example `openai/gpt-oss-120b`; check that it is still listed).

**Alternative: OpenRouter.** Use `https://openrouter.ai/api/v1` and a model ID ending in `:free`.
In OpenRouter's privacy settings, keep "allow training" **off**.

Avoid free tiers whose terms let the provider use or human-review your users' messages (for example,
Google's free Gemini API tier). Free tiers have small daily limits shared by *all* your users: fine for
testing, but plan on a paid tier before a real launch.

### 2. Deploy the function

**Option A: in the Supabase dashboard (no tools needed)**
1. **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly `companion-chat`, delete the sample code, and paste in all of
   `supabase/functions/companion-chat/index.ts`. Click **Deploy**.
3. Open the function's **Details/Settings** and turn **off** "Verify JWT"/"Enforce JWT verification".
   (The function checks the user's login itself, which works with Supabase's new API keys.)

**Option B: with the Supabase CLI** (from this folder)

```bash
npx supabase login
```

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

```bash
npx supabase functions deploy companion-chat --no-verify-jwt
```

### 3. Add the secrets

Dashboard: **Edge Functions** → **Secrets** → add `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`.
Or with the CLI:

```bash
npx supabase secrets set AI_API_KEY=your-key AI_BASE_URL=https://api.groq.com/openai/v1 AI_MODEL=your-model-id
```

The AI key goes **only** here, never in `.env` or the app. To switch provider later, just change these
three secrets; no code changes or app update needed.

### What the function does
Checks the user is logged in → validates the message (max 2000 characters) → limits each user to
8 messages a minute and 150 a day → if the message contains crisis language, replies with fixed safety
guidance and a "Get help now" card (no AI involved) → otherwise sends the person's first name, the
last 20 messages of that conversation and a short, non-identifying background (occupation, what feels hardest, goals,
country, preferred language and today's check-in; never full name, city, school or company, grades, notes or answers) to the AI, with instructions built from the companion name and
style the user chose (Calm Listener, Gentle Motivator, Thoughtful Companion, Growth Coach or Mindfulness Guide; the safety rules are the same for all five) →
streams the reply to the app word by word as it is written → saves both messages once the reply is
complete → done. If the connection drops halfway, nothing is saved and the app offers a retry. If the AI is
not set up or fails, the app shows a clear message and lets you retry; nothing fake is ever shown.

## Set up account deletion (free, one time)

"Delete account" needs a second small server function, `delete-account`, because only the server is
allowed to delete a login. It needs **no secrets**: Supabase gives every function its URL and server key.

**Dashboard:** **Edge Functions** → **Deploy a new function** → **Via Editor** → name it exactly
`delete-account`, paste in all of `supabase/functions/delete-account/index.ts` → **Deploy** → in its
settings turn **off** "Verify JWT" (it checks the login itself).

**Or CLI:**

```bash
npx supabase functions deploy delete-account --no-verify-jwt
```

What it does: reads the user from their login token (never from the request, so nobody can delete
someone else) → deletes that login. The database then removes their profile, mood check-ins,
activities, conversations, messages and reminder settings automatically (`on delete cascade`). The app
also cancels reminders and clears its offline activity copy on the phone. If anything fails, the app
says so and nothing is hidden or faked.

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

**Reminders:** two optional ones, a 🌱 morning "today's small step" and a 🌙 evening check-in. They are local notifications scheduled on the phone (no push server), and they work in
Expo Go on Android. Android 13+ asks for permission once; if the user says no, NaVi never asks again
and instead shows a button to open phone settings. On Android they may arrive a few minutes late, as
Android batches notifications to save battery. Reminders don't work in the web version.

**Talking out loud** uses the phone's speech recognition, which Expo Go does not include. In Expo Go
the 🎤 screen explains this and everything else works; build the APK (below) to talk out loud. After
adding voice, an APK built before Phase 10 must be rebuilt (`npm run setup` offers the build).

## Build an installable APK (free)

Expo builds the APK on its servers, so you don't need Android Studio. You need a free Expo account
(sign up at expo.dev). The free plan includes a limited number of builds per month, which is plenty
for testing.

1. Log in (once):

   ```bash
   npx eas-cli@latest login
   ```

2. Link the project (once). Say **yes** when it offers to create the project:

   ```bash
   npx eas-cli@latest init
   ```

3. Give the build your Supabase URL and publishable key (once). Your `.env` is never uploaded, so
   the build gets these two **public** values from Expo instead. Use the same values as in `.env`:

   ```bash
   npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://your-project-ref.supabase.co --environment preview --visibility plaintext
   ```

   ```bash
   npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value your-publishable-key --environment preview --visibility plaintext
   ```

   Never add the AI key, the secret/service-role key or the database password here: those stay in
   Supabase only.

4. Build:

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

   When asked to generate a new Android keystore, say **yes** (Expo stores it safely for you). The build
   takes roughly 10–30 minutes. When it finishes you get a link and a QR code.

5. Open the link on your phone, download the APK and install it. Android will ask you to allow
   installing apps from your browser; allow it for this install.

To share the app with testers, send them the same link. For the Google Play Store later, build with
`--profile production` (an `.aab` file) instead.

Then work through **TESTING.md** on the phone.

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
    edit-profile.tsx, reminders.tsx, delete-account.tsx
    privacy.tsx, about.tsx, crisis-support.tsx
  components/     Reusable UI (buttons, cards, chat bubble, mood picker, Happy Meter…)
  constants/      theme.ts (colours/typography), config.ts, content, activities, crisis resources
  hooks/          React hooks
  lib/            Logic and helpers (Supabase client, secure session storage, errors, dates, mood stats…)
  providers/      Shared state: session (Supabase Auth + profile), mood entries, daily activities
  services/       Database and server calls (profiles, reminders, mood, activities, chat, account) and notifications
  types/          Shared TypeScript types
supabase/
  migrations/     Database tables, Row Level Security policies and privileges
  functions/companion-chat/  Secure AI chat server function
  functions/delete-account/  Permanent account deletion server function
scripts/db-tests/ Local security tests for the database rules
scripts/make-icons.js  Redraws the app icons and splash image from the logo in assets/brand
eas.json          APK / Play Store build profiles (Expo Build)
TESTING.md        Checklist for testing on a real Android phone
SECURITY.md       What protects users' data and wellbeing, and settings to keep on
```

## Configuration

- **Theme:** change colours, fonts and spacing in `src/constants/theme.ts`.
- **Crisis resources:** `src/constants/crisis.ts` lists India's 112 (emergency) and Tele-MANAS 14416
  (Government of India, free 24×7 mental-health support), checked against official sources in Dec 2026.
  The same numbers appear in the chat's crisis reply (`supabase/functions/companion-chat/index.ts`), so
  redeploy that function if you change them. Re-check them before each release, and never guess numbers.
- **Environment:** copy `.env.example` to `.env`. Only public values go there.
  AI keys and the Supabase service-role key are **never** put in the app; they live in Supabase secrets.
