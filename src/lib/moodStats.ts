import { toLocalDateKey } from '@/lib/dates';
import type { MoodEntry, MoodScore } from '@/types';

export interface DayPoint {
  dateKey: string;
  /** Short weekday label, e.g. "Mon". */
  label: string;
  score: MoodScore | null;
}

/** The last 7 local days (oldest first), with the recorded score or null. */
export function lastSevenDays(entries: MoodEntry[], today: Date = new Date()): DayPoint[] {
  const byDate = new Map(entries.map((e) => [e.entryDate, e.moodScore]));
  const days: DayPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = toLocalDateKey(d);
    days.push({
      dateKey: key,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      score: byDate.get(key) ?? null,
    });
  }
  return days;
}

export interface WeeklySummary {
  todayScore: MoodScore | null;
  /** Average of recorded days in the last 7 days, rounded to 1 decimal. null if none. */
  weeklyAverage: number | null;
  checkInCount: number;
  days: DayPoint[];
}

/** Computes the Happy Meter figures purely from real entries. Never invents data. */
export function weeklySummary(entries: MoodEntry[], today: Date = new Date()): WeeklySummary {
  const days = lastSevenDays(entries, today);
  const recorded = days.filter((d) => d.score !== null).map((d) => d.score as number);
  const weeklyAverage = recorded.length
    ? Math.round((recorded.reduce((a, b) => a + b, 0) / recorded.length) * 10) / 10
    : null;
  return {
    todayScore: days[days.length - 1].score,
    weeklyAverage,
    checkInCount: recorded.length,
    days,
  };
}
