import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Privacy lock settings. Stored on this phone only: fingerprints and PINs belong to the device. */
export interface AppLockSettings {
  enabled: boolean;
  /** Block screenshots and hide NaVi's content in the recent-apps screen. */
  hideContent: boolean;
}

export const appLockSupported = Platform.OS === 'android' || Platform.OS === 'ios';
const KEY = 'navi.applock.v1';
const OFF: AppLockSettings = { enabled: false, hideContent: false };

export async function loadAppLock(): Promise<AppLockSettings> {
  if (!appLockSupported) return OFF;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? { ...OFF, ...(JSON.parse(raw) as Partial<AppLockSettings>) } : OFF;
  } catch {
    return OFF;
  }
}

export async function saveAppLock(s: AppLockSettings): Promise<void> {
  if (appLockSupported) await SecureStore.setItemAsync(KEY, JSON.stringify(s));
}

/** Called on log out and account deletion, so the next person on this phone starts fresh. */
export async function clearAppLock(): Promise<void> {
  if (appLockSupported) await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
}
