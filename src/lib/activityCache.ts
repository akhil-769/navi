import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ActivityItem } from '@/services/activities';

/**
 * On-phone cache of daily activities so they survive restarts and short offline periods.
 * Activity texts are generic suggestions (not personal), so plain AsyncStorage is fine here.
 * `dirty` means the day has changes that have not reached the server yet.
 */
export interface CachedDay {
  items: ActivityItem[];
  dirty: boolean;
}

type CacheFile = Record<string, CachedDay>; // keyed by YYYY-MM-DD

const KEEP_DAYS = 7;
const keyFor = (userId: string) => `navi.activities.v1.${userId}`;

export async function readActivityCache(userId: string): Promise<CacheFile> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as CacheFile) : {};
  } catch {
    return {}; // a damaged cache is not fatal: the server copy is the source of truth
  }
}

export async function writeActivityDay(userId: string, dateKey: string, day: CachedDay): Promise<void> {
  const cache = await readActivityCache(userId);
  cache[dateKey] = day;
  // Drop old days that are already synced.
  const dates = Object.keys(cache).sort().reverse();
  for (const d of dates.slice(KEEP_DAYS)) {
    if (!cache[d].dirty) delete cache[d];
  }
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(cache));
}

export async function clearActivityCache(userId: string): Promise<void> {
  await AsyncStorage.removeItem(keyFor(userId));
}
