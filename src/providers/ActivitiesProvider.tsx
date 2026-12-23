import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { ACTIVITY_TEMPLATES } from '@/constants/activities';
import { config } from '@/constants/config';
import { useLocalDateKey } from '@/hooks/useLocalDateKey';
import { readActivityCache, writeActivityDay } from '@/lib/activityCache';
import { pickDailyActivities } from '@/lib/activities';
import { toLocalDateKey } from '@/lib/dates';
import { useSession } from '@/providers/SessionProvider';
import * as service from '@/services/activities';
import type { ActivityItem } from '@/services/activities';

export interface TodayActivity extends ActivityItem {
  icon: string;
}

interface ActivitiesContextValue {
  status: 'loading' | 'ready';
  items: TodayActivity[];
  completedCount: number;
  /** Completed in the last 7 days including today; null until known. */
  weekCompleted: number | null;
  /** True while there are changes on this phone that have not reached the server. */
  pendingSync: boolean;
  /** True when the last attempt to reach the server failed. */
  offline: boolean;
  toggle: (templateId: string) => void;
}

const ActivitiesContext = createContext<ActivitiesContextValue | null>(null);

const RETRY_MS = 20_000;
const iconFor = (templateId: string) =>
  ACTIVITY_TEMPLATES.find((t) => t.id === templateId)?.icon ?? 'leaf-outline';

/**
 * Today's three activities.
 *
 * How it stays reliable:
 *  1. The cached copy on the phone is shown immediately (works offline, survives restarts).
 *  2. Unsynced changes from any recent day are pushed to the server.
 *  3. The server copy is loaded; if today has none yet, today's suggestions are picked and saved.
 * Ticking an activity updates the screen and cache at once, then syncs in the background,
 * retrying when the app returns to the foreground or every 20 seconds while offline.
 */
export function ActivitiesProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useSession();
  const dateKey = useLocalDateKey();
  const userId = user?.id ?? null;

  const [day, setDay] = useState<{ dateKey: string; items: ActivityItem[]; dirty: boolean } | null>(null);
  const [offline, setOffline] = useState(false);
  const [pastWeekCompleted, setPastWeekCompleted] = useState<number | null>(null);

  // Latest state for callbacks, so a tick made while loading is never overwritten.
  const dayRef = useRef(day);
  useEffect(() => {
    dayRef.current = day;
  }, [day]);

  // All cache writes and server syncs run one after another, never in parallel.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(task, task);
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  /** Pushes every unsynced day in the cache to the server. Returns true if all succeeded. */
  const syncDirty = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    const cache = await readActivityCache(userId);
    let allOk = true;
    for (const [d, cached] of Object.entries(cache)) {
      if (!cached.dirty) continue;
      try {
        await service.upsertDay(userId, d, cached.items);
        await writeActivityDay(userId, d, { items: cached.items, dirty: false });
      } catch {
        allOk = false;
      }
    }
    return allOk;
  }, [userId]);

  // Load today's activities whenever the user or the date changes.
  useEffect(() => {
    if (!userId || !profile) return;
    let cancelled = false;

    enqueue(async () => {
      const cache = await readActivityCache(userId);
      const cached = cache[dateKey];
      if (cached && !cancelled) setDay({ dateKey, ...cached });

      try {
        const synced = await syncDirty();
        let items = await service.fetchDay(dateKey);
        if (items.length === 0) {
          // First open today: pick suggestions (or reuse ones created offline) and save them.
          items =
            cached?.items ??
            pickDailyActivities({
              userId,
              dateKey,
              profession: profile.profession,
              interests: profile.interests,
              goals: profile.goals,
              age: profile.age,
              count: config.dailyActivityCount,
            }).map((t) => ({ templateId: t.id, text: t.text, completed: false, completedAt: null }));
          await service.upsertDay(userId, dateKey, items);
          items = await service.fetchDay(dateKey);
        }
        if (cancelled) return;
        const local = dayRef.current;
        if (!(local?.dateKey === dateKey && local.dirty)) {
          await writeActivityDay(userId, dateKey, { items, dirty: false });
          if (!cancelled) setDay({ dateKey, items, dirty: false });
        }
        setOffline(!synced);

        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - 6);
        service
          .countCompletedBefore(dateKey, toLocalDateKey(weekStart))
          .then((n) => !cancelled && setPastWeekCompleted(n))
          .catch(() => undefined);
      } catch {
        if (cancelled) return;
        // Offline and nothing cached for today: suggest locally and save to the server later.
        if (!cached) {
          const items = pickDailyActivities({
            userId,
            dateKey,
            profession: profile.profession,
            interests: profile.interests,
            goals: profile.goals,
            age: profile.age,
            count: config.dailyActivityCount,
          }).map((t) => ({ templateId: t.id, text: t.text, completed: false, completedAt: null }));
          await writeActivityDay(userId, dateKey, { items, dirty: true });
          if (!cancelled) setDay({ dateKey, items, dirty: true });
        }
        setOffline(true);
      }
    });

    return () => {
      cancelled = true;
    };
    // The profile object changes when it is edited; only the fields used for picking matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, dateKey, profile?.profession, profile?.interests.join(','), profile?.goals.join(','), profile?.age, enqueue, syncDirty]);

  /** Background sync with a small state update when it finishes. */
  const trySync = useCallback(() => {
    enqueue(async () => {
      const ok = await syncDirty();
      setOffline(!ok);
      if (!ok || !userId) return;
      // Only clear the flag if nothing new was ticked while this sync was running.
      const cache = await readActivityCache(userId);
      setDay((d) => (d && !cache[d.dateKey]?.dirty ? { ...d, dirty: false } : d));
    });
  }, [enqueue, syncDirty, userId]);

  const toggle = useCallback(
    (templateId: string) => {
      const current = dayRef.current;
      if (!userId || !current) return;
      const items = current.items.map((i) =>
        i.templateId === templateId
          ? { ...i, completed: !i.completed, completedAt: !i.completed ? new Date().toISOString() : null }
          : i,
      );
      const next = { dateKey: current.dateKey, items, dirty: true };
      dayRef.current = next;
      setDay(next);
      enqueue(() => writeActivityDay(userId, next.dateKey, { items, dirty: true }));
      trySync();
    },
    [userId, enqueue, trySync],
  );

  // Retry unsynced changes when the app comes back to the foreground, and periodically.
  const pending = !!day?.dirty;
  useEffect(() => {
    if (!pending) return;
    const sub = AppState.addEventListener('change', (s) => s === 'active' && trySync());
    const timer = setInterval(trySync, RETRY_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [pending, trySync]);

  const value = useMemo<ActivitiesContextValue>(() => {
    const current = day && day.dateKey === dateKey ? day : null;
    const items = (current?.items ?? []).map((i) => ({ ...i, icon: iconFor(i.templateId) }));
    const completedCount = items.filter((i) => i.completed).length;
    return {
      status: current ? 'ready' : 'loading',
      items,
      completedCount,
      weekCompleted: pastWeekCompleted === null ? null : pastWeekCompleted + completedCount,
      pendingSync: !!current?.dirty,
      offline,
      toggle,
    };
  }, [day, dateKey, pastWeekCompleted, offline, toggle]);

  return <ActivitiesContext.Provider value={value}>{children}</ActivitiesContext.Provider>;
}

export function useActivities(): ActivitiesContextValue {
  const ctx = useContext(ActivitiesContext);
  if (!ctx) throw new Error('useActivities must be used inside <ActivitiesProvider>');
  return ctx;
}
