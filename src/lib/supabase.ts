import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { config, isSupabaseConfigured } from '@/constants/config';
import { secureSessionStorage } from '@/lib/secureStorage';

/**
 * The single Supabase client for the app, or null when .env has not been filled in yet
 * (the app then shows a setup screen instead of crashing).
 * It only ever uses the PUBLIC publishable key; Row Level Security protects the data.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: {
        storage: secureSessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

/** Returns the client or throws a clear error. Use inside services. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('NaVi is not connected to its server yet. Check your .env settings.');
  return supabase;
}

// Only refresh the session token while the app is in the foreground (Supabase recommendation).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
