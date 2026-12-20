import * as LocalAuthentication from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { appLockSupported, loadAppLock, saveAppLock, type AppLockSettings } from '@/lib/appLock';

/** Lock again if NaVi was in the background for longer than this. */
const RELOCK_AFTER_MS = 15_000;

interface AppLockValue {
  supported: boolean;
  settings: AppLockSettings;
  locked: boolean;
  /** Shows the fingerprint / phone PIN prompt. Resolves true if it succeeded. */
  authenticate: (prompt?: string) => Promise<boolean>;
  unlock: () => Promise<void>;
  update: (next: AppLockSettings) => Promise<void>;
  /** Whether this phone has a screen lock (PIN, pattern, password or biometrics) set up. */
  deviceHasLock: () => Promise<boolean>;
}

const Ctx = createContext<AppLockValue | null>(null);

export function AppLockProvider({ active, children }: { active: boolean; children: ReactNode }) {
  const [settings, setSettings] = useState<AppLockSettings>({ enabled: false, hideContent: false });
  const [locked, setLocked] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const backgroundAt = useRef<number | null>(null);
  const authenticating = useRef(false);

  // Load saved settings; lock straight away on a cold start if enabled.
  useEffect(() => {
    let cancelled = false;
    loadAppLock().then((s) => {
      if (cancelled) return;
      setSettings(s);
      setLocked(s.enabled);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [active]);

  // Re-lock after time in the background. The system's own prompt also sends the app to the
  // background briefly, so ignore changes while it is showing.
  useEffect(() => {
    if (!appLockSupported) return;
    const sub = AppState.addEventListener('change', (next) => {
      if (authenticating.current) return;
      if (next === 'background') backgroundAt.current = Date.now();
      if (next === 'active' && backgroundAt.current !== null) {
        const away = Date.now() - backgroundAt.current;
        backgroundAt.current = null;
        if (settings.enabled && away > RELOCK_AFTER_MS) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [settings.enabled]);

  // Screenshot blocking + blank preview in recent apps (Android FLAG_SECURE; iOS blur).
  useEffect(() => {
    if (!appLockSupported || !loaded) return;
    const on = active && settings.hideContent;
    (on ? ScreenCapture.preventScreenCaptureAsync('navi') : ScreenCapture.allowScreenCaptureAsync('navi')).catch(
      () => undefined,
    );
  }, [active, loaded, settings.hideContent]);

  const authenticate = useCallback(async (prompt = 'Unlock NaVi') => {
    if (!appLockSupported) return false;
    authenticating.current = true;
    try {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Cancel' });
      return r.success;
    } catch {
      return false;
    } finally {
      // Let the AppState change caused by the prompt settle before listening again.
      setTimeout(() => (authenticating.current = false), 800);
    }
  }, []);

  const unlock = useCallback(async () => {
    if (await authenticate()) setLocked(false);
  }, [authenticate]);

  const update = useCallback(async (next: AppLockSettings) => {
    await saveAppLock(next);
    setSettings(next);
  }, []);

  const deviceHasLock = useCallback(async () => {
    if (!appLockSupported) return false;
    try {
      return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({ supported: appLockSupported, settings, locked: active && settings.enabled && locked, authenticate, unlock, update, deviceHasLock }),
    [active, settings, locked, authenticate, unlock, update, deviceHasLock],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppLock(): AppLockValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppLock must be used inside AppLockProvider');
  return v;
}
