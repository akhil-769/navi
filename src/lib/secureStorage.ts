import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Storage adapter for the Supabase session.
 *
 * On Android/iOS the session is kept in the device's encrypted keystore (expo-secure-store).
 * Some platforms reject very large values, so long strings are split into chunks.
 * On web (used only for previews during development) it falls back to localStorage.
 */
const CHUNK_SIZE = 1800;

const chunkKey = (key: string, i: number) => `${key}.${i}`;
const countKey = (key: string) => `${key}.count`;

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;

  const countText = await SecureStore.getItemAsync(countKey(key));
  if (!countText) return null;
  const count = Number(countText);
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const part = await SecureStore.getItemAsync(chunkKey(key, i));
    if (part === null) return null; // incomplete write: treat as signed out
    parts.push(part);
  }
  return parts.join('');
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  const countText = await SecureStore.getItemAsync(countKey(key));
  const count = countText ? Number(countText) : 0;
  await SecureStore.deleteItemAsync(countKey(key));
  for (let i = 0; i < count; i++) {
    await SecureStore.deleteItemAsync(chunkKey(key, i));
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await removeItem(key);
  const count = Math.ceil(value.length / CHUNK_SIZE);
  for (let i = 0; i < count; i++) {
    await SecureStore.setItemAsync(chunkKey(key, i), value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
  }
  // Written last, so a half-finished write is never read back as a valid session.
  await SecureStore.setItemAsync(countKey(key), String(count));
}

export const secureSessionStorage = { getItem, setItem, removeItem };
