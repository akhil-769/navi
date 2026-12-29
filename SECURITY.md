# NaVi security and safety

How NaVi protects people's data and wellbeing, and what the app owner should keep switched on.

## What's built in
**Keys and secrets**
- The AI key and Supabase's secret key exist only on the server (Supabase secrets). The app contains
  only the public project URL and publishable key. Every build is scanned for secrets in testing.
- `npm run setup` never prints a secret, never puts one on a command line, and never writes one to the
  project. The AI key goes to Supabase through a temporary file that is deleted right away.

**Private data**
- Row Level Security on every table: people can only ever read or change their own rows
  (47 automated database tests try to break this).
- Signed-out visitors can't read anything. The app can't write AI messages itself, so replies can't be faked.
- Login sessions are kept in the phone's encrypted secure storage. Mood notes and conversations are
  never cached on the phone.
- **Privacy lock** (optional): fingerprint or phone PIN to open NaVi, again after 15 seconds in the
  background. **Hide content** blocks screenshots and blanks NaVi in the recent-apps screen.
- **Delete account** runs on the server and removes everything (cascade), not just hides it.
- New passwords need 8+ characters with a letter and a number, and can't be common or contain the email.
- No advertising or tracking SDKs. Message content is never written to server logs.

**Wellbeing safety**
- Crisis language (English, Hinglish and Hindi) gets a fixed, reviewed reply with **112** and
  **Tele-MANAS 14416** instead of an AI reply, plus a "Get help now" card. The AI's instructions repeat
  the same rule for anything the word check misses. Detection is never perfect, and the app says so.
- Every companion style is told it is an AI, not a therapist or doctor: no diagnosing, no medication
  advice, never claiming to be human.
- Users can long-press any reply to **report** it. Reports are saved privately for review.
- Rate limits: 8 messages a minute and 150 a day per person (protects the free AI quota too).
- Adults only (18+), confirmed at sign-up.
- **Memory** (Phase 9) keeps only small, everyday things. Three layers keep sensitive topics out:
  messages about health, trauma, loss, religion, money and similar are never checked for memories;
  the AI is told exactly what it may not pick out; and every suggestion is filtered again on the
  server. The user sees each new memory under the reply, can edit or delete any of them, forget
  everything, or switch memory off. Memories are only saved after the conversation itself is saved,
  users cannot plant memories for others (RLS + column grants), and the list is capped at 100.
- **Voice** (Phase 10): NaVi never records or stores audio. The phone's speech service turns speech
  into text (on-device when the phone supports it, otherwise usually Google's service, as the privacy
  notice says), and only that text is sent, like a typed message. The microphone is asked for only when
  the user taps to talk, and listening stops when they leave the screen or the app. Crisis messages
  spoken aloud get the same fixed safe reply, read out in full, with "Get help now", and listening does
  not resume by itself.
- What reaches the AI provider is minimal and documented in the in-app privacy notice: never full
  name, city, school or company, grades, household, notes or answers to daily questions. All
  user-written text is clipped to one plain line and framed as information, not instructions.

## Review reports regularly
Supabase dashboard → **Table Editor** → `message_reports`. Each row links to the AI reply
(`message_id`). Look out for "harmful" reports first. If replies keep going wrong, adjust the
instructions in `supabase/functions/companion-chat/index.ts` and redeploy.

## Recommended Supabase dashboard settings
- **Authentication → Sign In / Providers → Email:** keep **Confirm email** on for real users.
- **Authentication → URL Configuration:** set the Site URL to a page you control (it's where the
  confirmation link lands), with its full path, e.g. `https://akhil-769.github.io/navi/`. NaVi also
  sends its own address with every email request. Links to other sites are refused by Supabase.
- Email links log people in on the website. The login is removed from the address bar before the page
  opens. The sign-up page does say when an email already has an account, so people aren't left waiting
  for an email that never comes; the password-reset page doesn't.
- **Authentication → Policies / Passwords:** set the minimum password length to at least 8. If your
  plan offers leaked-password protection, switch it on.
- **Authentication → Rate Limits:** keep the defaults (they slow down password guessing).
- Never share the `service_role` / `sb_secret_` key or the database password with anyone, including
  in chats or screenshots.

## Known, accepted items
- `npm audit` lists 3 moderate warnings in Expo's build tools (`minimatch` used by
  `@expo/fingerprint`). This code runs only on your computer while building and isn't part of the
  app. npm's only suggested fix is downgrading Expo by several versions, which would break the app.
  It will go away with a future Expo update.
- Crisis detection uses phrases, so it can miss unusual wording. The AI's own instructions and the
  always-visible "Get help now" button are the backup.
- **Joke of the day and weekly reflection** are written by the `daily-extras` function on the server
  (the AI key never reaches the app) and saved in `daily_jokes` / `weekly_reflections`, which users can
  read but never write (RLS + grants). At most one AI call per person per day for each. The reflection
  reads the person's own messages from the last 7 days only when memory is on. Both are deleted with
  the account.
- **Voice check-ins** are off until the person switches them on. No audio is recorded or kept: only
  timing and volume numbers are worked out while the phone's speech recogniser runs, and the
  person's baseline stays on their phone (cleared on switch-off, reset or sign-out). A mood is used
  only after the person confirms it, only for that conversation, and is saved to `voice_checkins`
  only if they choose to (RLS: owner-only read, insert and delete, no edits). NaVi never claims to
  detect emotions or diagnose anything.

