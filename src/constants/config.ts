/**
 * App-wide configuration.
 * Only PUBLIC values belong in the app. Secrets (AI keys, Supabase service-role key)
 * live in Supabase Edge Function secrets and never in this file or in EXPO_PUBLIC_* variables.
 */
export const config = {
  appName: 'NaVi',
  tagline: 'Listening Beyond Words',
  minimumAge: 18,
  dailyActivityCount: 3,
  /** Maximum characters in a single chat message (also enforced on the server). */
  maxMessageLength: 2000,
  /** Maximum characters in a mood journal note. */
  maxJournalLength: 1000,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
} as const;

export const isSupabaseConfigured = () =>
  config.supabaseUrl.startsWith('https://') && config.supabaseAnonKey.length > 20;
