import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useLocalDateKey } from '@/hooks/useLocalDateKey';
import { friendlyError } from '@/lib/errors';
import { weeklySummary, type WeeklySummary } from '@/lib/moodStats';
import { useSession } from '@/providers/SessionProvider';
import * as moodService from '@/services/mood';
import type { MoodEntry, MoodScore, WellnessCheck } from '@/types';

/** How many past check-ins to load (about two months). */
const HISTORY_LIMIT = 60;

interface MoodContextValue {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  entries: MoodEntry[];
  todayEntry: MoodEntry | null;
  summary: WeeklySummary;
  dateKey: string;
  refresh: () => void;
  /** Saves today's check-in. Throws a friendly error if it could not be saved. */
  saveToday: (moodScore: MoodScore, note: string | null, wellness?: WellnessCheck) => Promise<void>;
}

const MoodContext = createContext<MoodContextValue | null>(null);

/**
 * Shares mood data between Home and the Mood tab.
 * Mood notes are personal, so they are NOT cached on the phone: they are only kept in memory
 * and in the user's private database.
 */
export function MoodProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const dateKey = useLocalDateKey();
  const [entries, setEntries] = useState<MoodEntry[] | null>(null);
  const [failure, setFailure] = useState<{ attempt: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    moodService
      .fetchMoodEntries(HISTORY_LIMIT)
      .then((e) => {
        if (!cancelled) setEntries(e);
      })
      .catch((e) => {
        if (!cancelled) {
          setFailure({ attempt, message: friendlyError(e, 'We could not load your check-ins.') });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, dateKey]);

  const saveToday = useCallback(
    async (moodScore: MoodScore, note: string | null, wellness: WellnessCheck = moodService.EMPTY_WELLNESS) => {
      if (!user) throw new Error('Please log in again.');
      try {
        const saved = await moodService.saveMoodEntry(user.id, { moodScore, note, entryDate: dateKey, wellness });
        setEntries((cur) =>
          [saved, ...(cur ?? []).filter((e) => e.entryDate !== saved.entryDate)].sort((a, b) =>
            b.entryDate.localeCompare(a.entryDate),
          ),
        );
      } catch (e) {
        throw new Error(friendlyError(e, 'Your check-in was not saved. Please try again.'));
      }
    },
    [user, dateKey],
  );

  const refresh = useCallback(() => setAttempt((a) => a + 1), []);

  const value = useMemo<MoodContextValue>(() => {
    const list = entries ?? [];
    const currentFailure = !entries && failure?.attempt === attempt ? failure : null;
    return {
      status: entries ? 'ready' : currentFailure ? 'error' : 'loading',
      error: currentFailure?.message ?? null,
      entries: list,
      todayEntry: list.find((e) => e.entryDate === dateKey) ?? null,
      summary: weeklySummary(list),
      dateKey,
      refresh,
      saveToday,
    };
  }, [entries, failure, attempt, dateKey, refresh, saveToday]);

  return <MoodContext.Provider value={value}>{children}</MoodContext.Provider>;
}

export function useMood(): MoodContextValue {
  const ctx = useContext(MoodContext);
  if (!ctx) throw new Error('useMood must be used inside <MoodProvider>');
  return ctx;
}
