import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { NotificationPreferences, Profile } from '@/types';

/**
 * Session state for the whole app.
 *
 * PHASE 1 (current): an in-memory PREVIEW so every screen and route guard can be tried.
 * Nothing is saved: closing the app signs you out. `isPreview` is true so screens can say so.
 * PHASE 2 replaces the internals with Supabase Auth + the `profiles` table while keeping
 * this same interface, so screens do not need to change.
 */

export interface SessionUser {
  id: string;
  email: string;
}

export interface SessionContextValue {
  status: 'loading' | 'ready';
  user: SessionUser | null;
  profile: Profile | null;
  notificationPrefs: NotificationPreferences | null;
  isPreview: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (profile: Omit<Profile, 'id'>) => Promise<void>;
  saveNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences | null>(null);

  const signIn = useCallback(async (email: string) => {
    setUser({ id: `preview-${email.toLowerCase()}`, email });
  }, []);

  const signUp = useCallback(async (email: string) => {
    setUser({ id: `preview-${email.toLowerCase()}`, email });
    setProfile(null);
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    setProfile(null);
    setNotificationPrefs(null);
  }, []);

  const saveProfile = useCallback(
    async (p: Omit<Profile, 'id'>) => {
      if (!user) throw new Error('You need to be signed in.');
      setProfile({ ...p, id: user.id });
    },
    [user],
  );

  const saveNotificationPrefs = useCallback(async (prefs: NotificationPreferences) => {
    setNotificationPrefs(prefs);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      status: 'ready',
      user,
      profile,
      notificationPrefs,
      isPreview: true,
      signIn,
      signUp,
      signOut,
      saveProfile,
      saveNotificationPrefs,
    }),
    [user, profile, notificationPrefs, signIn, signUp, signOut, saveProfile, saveNotificationPrefs],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}
