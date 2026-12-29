/**
 * App-wide configuration.
 * Only PUBLIC values belong in the app. Secrets (AI keys, Supabase secret/service-role key)
 * live in Supabase Edge Function secrets and never in this file or in EXPO_PUBLIC_* variables.
 */
export const config = {
  appName: 'NaVi',
  tagline: 'Listening Beyond Words',
  /** Where email links bring people back to when they signed up in the phone app. */
  websiteUrl: 'https://akhil-769.github.io/navi/',
  minimumAge: 18,
  dailyActivityCount: 3,
  /** Maximum characters in a single chat message (also enforced on the server). */
  maxMessageLength: 2000,
  /** Maximum characters in a mood journal note (also enforced by the database). */
  maxJournalLength: 1000,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  /** The public "publishable" key (older projects call it the "anon" key). */
  supabasePublishableKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
} as const;

export const isSupabaseConfigured = () =>
  /^https?:\/\/.+/.test(config.supabaseUrl) &&
  !config.supabaseUrl.includes('your-project-ref') &&
  config.supabasePublishableKey.length > 20 &&
  !config.supabasePublishableKey.startsWith('your-');
