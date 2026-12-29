import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { clearActivityCache } from '@/lib/activityCache';
import { clearVoiceState } from '@/lib/voiceBaseline';
import { clearAppLock } from '@/lib/appLock';
import { emailReturnUrl, takeAuthLink } from '@/lib/authLink';
import { friendlyError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { deleteAccountOnServer } from '@/services/account';
import { deleteSessionChats } from '@/services/chat';
import { cancelReminders } from '@/services/notifications';
import * as profileService from '@/services/profile';
import type { ChatPrefs, HumorStyle, NotificationPreferences, Profile } from '@/types';

/**
 * Session state for the whole app, backed by Supabase Auth and the `profiles` table.
 *
 * status:
 *  - 'loading'  checking the saved session / loading the profile
 *  - 'ready'    we know who the user is (or that nobody is signed in)
 *  - 'error'    signed in, but the profile could not be loaded (e.g. offline); can retry
 */

export interface SessionUser {
  id: string;
  email: string;
}

export interface SessionContextValue {
  status: 'loading' | 'ready' | 'error';
  /** True when .env is missing the Supabase settings. */
  configMissing: boolean;
  user: SessionUser | null;
  profile: Profile | null;
  notificationPrefs: NotificationPreferences | null;
  loadError: string | null;
  /** Resolves with needsEmailConfirmation=true when the password is right but the email isn't confirmed yet. */
  signIn: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  /** Resolves with needsEmailConfirmation=true when Supabase requires the email to be confirmed first. */
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  resendConfirmation: (email: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  /** True after opening the link in a password-reset email, until a new password is saved or skipped. */
  choosingPassword: boolean;
  setNewPassword: (password: string) => Promise<void>;
  skipNewPassword: () => void;
  /** Deletes the chats from this login, then logs out. */
  signOut: () => Promise<void>;
  /** Permanently deletes the account and all data, then signs out and clears this phone. */
  deleteAccount: () => Promise<void>;
  /** A one-off message for the Welcome screen (e.g. after deleting an account). */
  notice: string | null;
  clearNotice: () => void;
  saveProfile: (profile: Omit<Profile, 'id'>) => Promise<void>;
  saveNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>;
  /** Lets the companion remember small things from chats, or stops it. */
  setMemoryEnabled: (enabled: boolean) => Promise<void>;
  setHumorStyle: (style: HumorStyle) => Promise<void>;
  setChatPrefs: (patch: Partial<ChatPrefs>) => Promise<void>;
  reload: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/** The right password, but the email link hasn't been tapped yet. Older servers send only the message. */
const isUnconfirmed = (e: { code?: string; message: string }) =>
  e.code === 'email_not_confirmed' || /email not confirmed/i.test(e.message);

export function SessionProvider({ children }: { children: ReactNode }) {
  const configMissing = !supabase;
  const [authChecked, setAuthChecked] = useState(configMissing);
  const [user, setUser] = useState<SessionUser | null>(null);
  // Loaded data and errors are tagged with the user (and attempt) they belong to, so stale
  // results from a previous user or attempt are simply ignored.
  const [data, setData] = useState<{
    userId: string;
    profile: Profile | null;
    prefs: NotificationPreferences | null;
  } | null>(null);
  const [failure, setFailure] = useState<{ userId: string; attempt: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [choosingPassword, setChoosingPassword] = useState(false);

  // 1. Restore the saved session and listen for sign-in / sign-out / expiry.
  useEffect(() => {
    if (!supabase) return;
    const toUser = (u: { id: string; email?: string } | null | undefined): SessionUser | null =>
      u ? { id: u.id, email: u.email ?? '' } : null;

    // Opened from an email link? Then that link decides who is logged in.
    const auth = supabase.auth;
    const link = takeAuthLink();
    const restore = async () => {
      if (link?.kind === 'session') {
        const { data, error } = await auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
        if (data.session) {
          setChoosingPassword(link.recovery);
          return data.session;
        }
        if (error) setNotice("Your email link worked, but we couldn't log you in. Please log in with your password.");
      }
      const { data } = await auth.getSession();
      if (link?.kind === 'error' && !data.session) setNotice(link.message);
      return data.session;
    };
    restore()
      .then((session) => setUser(toUser(session?.user)))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));

    // Keep this callback synchronous: Supabase warns against awaiting its own calls in here.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser((prev) => {
        const next = toUser(session?.user);
        return prev?.id === next?.id && prev?.email === next?.email ? prev : next;
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // 2. Whenever the signed-in user changes (or on retry), load their profile and reminder settings.
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([profileService.fetchProfile(userId), profileService.fetchNotificationPrefs(userId)])
      .then(([profile, prefs]) => {
        if (!cancelled) setData({ userId, profile, prefs });
      })
      .catch((e) => {
        if (cancelled) return;
        setFailure({
          userId,
          attempt,
          message: friendlyError(e, 'We could not load your profile. Please try again.'),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  const current = data && data.userId === userId ? data : null;
  const profile = current?.profile ?? null;
  const notificationPrefs = current?.prefs ?? null;
  const currentFailure =
    !current && failure && failure.userId === userId && failure.attempt === attempt ? failure : null;
  const loadError = currentFailure?.message ?? null;

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error(friendlyError(new Error('not connected to its server')));
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error && isUnconfirmed(error)) return { needsEmailConfirmation: true };
    if (error) throw new Error(friendlyError(error));
    return { needsEmailConfirmation: false };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error(friendlyError(new Error('not connected to its server')));
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: emailReturnUrl() } });
    if (error) throw new Error(friendlyError(error));
    // For an email that already has an account, Supabase sends nothing and returns a user without
    // identities. If the password is right, simply log them in; otherwise say what happened.
    if (!data.session && data.user?.identities?.length === 0) {
      const existing = await supabase.auth.signInWithPassword({ email, password });
      if (existing.error && isUnconfirmed(existing.error)) return { needsEmailConfirmation: true };
      if (existing.error) throw new Error('This email already has an account. Log in instead, or reset your password if you have forgotten it.');
      return { needsEmailConfirmation: false };
    }
    // With "Confirm email" switched on, Supabase returns a user but no session yet.
    return { needsEmailConfirmation: !data.session };
  }, []);

  const resendConfirmation = useCallback(async (email: string) => {
    if (!supabase) throw new Error(friendlyError(new Error('not connected to its server')));
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: emailReturnUrl() } });
    if (error) throw new Error(friendlyError(error));
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) throw new Error(friendlyError(new Error('not connected to its server')));
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: emailReturnUrl() });
    if (error) throw new Error(friendlyError(error));
  }, []);

  const setNewPassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error(friendlyError(new Error('not connected to its server')));
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(friendlyError(error));
    setChoosingPassword(false);
  }, []);

  const skipNewPassword = useCallback(() => setChoosingPassword(false), []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setNotice(null);
    setChoosingPassword(false);
    // Chats from this login go first, while we are still allowed to delete them. If that fails (for
    // example offline), the person can still log out, and is told the chats are still there.
    try {
      await deleteSessionChats();
    } catch {
      setNotice(
        "You're logged out, but we couldn't delete this session's chats. Log in again and delete them in Companion › Conversations.",
      );
    }
    // Reminders belong to this person, so they stop when they log out of this phone.
    await Promise.all([
      cancelReminders().catch(() => undefined),
      clearAppLock(),
      userId ? clearVoiceState(userId).catch(() => undefined) : undefined,
    ]);
    const { error } = await supabase.auth.signOut();
    // If the server can't be reached, still clear the session on this device.
    if (error) await supabase.auth.signOut({ scope: 'local' });
  }, [userId]);

  const deleteAccount = useCallback(async () => {
    if (!supabase || !userId) throw new Error('Please log in again.');
    // 1. Delete on the server first. If this fails, nothing else changes.
    await deleteAccountOnServer();
    // 2. Then remove everything NaVi kept on this phone.
    await Promise.all([
      cancelReminders().catch(() => undefined),
      clearActivityCache(userId).catch(() => undefined),
      clearVoiceState(userId).catch(() => undefined),
      clearAppLock(),
    ]);
    setNotice('Your account and all your data have been permanently deleted.');
    await supabase.auth.signOut({ scope: 'local' });
  }, [userId]);

  const clearNotice = useCallback(() => setNotice(null), []);

  const saveProfile = useCallback(
    async (p: Omit<Profile, 'id'>) => {
      if (!userId) throw new Error('Please log in again.');
      try {
        const saved = await profileService.saveProfile(userId, p);
        setData((d) => ({ userId, profile: saved, prefs: d?.userId === userId ? d.prefs : null }));
      } catch (e) {
        throw new Error(friendlyError(e, 'We could not save your details. Please try again.'));
      }
    },
    [userId],
  );

  const saveNotificationPrefs = useCallback(
    async (prefs: NotificationPreferences) => {
      if (!userId) throw new Error('Please log in again.');
      try {
        const saved = await profileService.saveNotificationPrefs(userId, prefs);
        setData((d) => ({ userId, profile: d?.userId === userId ? d.profile : null, prefs: saved }));
      } catch (e) {
        throw new Error(friendlyError(e, 'We could not save your reminder settings. Please try again.'));
      }
    },
    [userId],
  );

  const setHumorStyle = useCallback(
    async (style: HumorStyle) => {
      if (!userId) throw new Error('Please log in again.');
      try {
        await profileService.setHumorStyle(userId, style);
        setData((d) =>
          d?.userId === userId && d.profile ? { ...d, profile: { ...d.profile, humorStyle: style } } : d,
        );
      } catch (e) {
        throw new Error(friendlyError(e, 'That setting was not saved. Please try again.'));
      }
    },
    [userId],
  );

  const setChatPrefs = useCallback(
    async (patch: Partial<ChatPrefs>) => {
      if (!userId) throw new Error('Please log in again.');
      try {
        await profileService.setChatPrefs(userId, patch);
        setData((d) =>
          d?.userId === userId && d.profile
            ? { ...d, profile: { ...d.profile, chatPrefs: { ...d.profile.chatPrefs, ...patch } } }
            : d,
        );
      } catch (e) {
        throw new Error(friendlyError(e, 'That setting was not saved. Please try again.'));
      }
    },
    [userId],
  );

  const setMemoryEnabled = useCallback(
    async (enabled: boolean) => {
      if (!userId) throw new Error('Please log in again.');
      try {
        await profileService.setMemoryEnabled(userId, enabled);
        setData((d) =>
          d?.userId === userId && d.profile ? { ...d, profile: { ...d.profile, memoryEnabled: enabled } } : d,
        );
      } catch (e) {
        throw new Error(friendlyError(e, 'That setting was not saved. Please try again.'));
      }
    },
    [userId],
  );

  const reload = useCallback(() => setAttempt((a) => a + 1), []);

  const status: SessionContextValue['status'] = !authChecked
    ? 'loading'
    : !user
      ? 'ready'
      : current
        ? 'ready'
        : currentFailure
          ? 'error'
          : 'loading';

  const value = useMemo<SessionContextValue>(
    () => ({
      status,
      configMissing,
      user,
      profile,
      notificationPrefs,
      loadError,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      choosingPassword,
      setNewPassword,
      skipNewPassword,
      signOut,
      deleteAccount,
      notice,
      clearNotice,
      saveProfile,
      saveNotificationPrefs,
      setMemoryEnabled,
      setHumorStyle,
      setChatPrefs,
      reload,
    }),
    [
      status,
      configMissing,
      user,
      profile,
      notificationPrefs,
      loadError,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      choosingPassword,
      setNewPassword,
      skipNewPassword,
      signOut,
      deleteAccount,
      notice,
      clearNotice,
      saveProfile,
      saveNotificationPrefs,
      setMemoryEnabled,
      setHumorStyle,
      setChatPrefs,
      reload,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}
