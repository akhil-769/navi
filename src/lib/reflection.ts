import { toLocalDateKey } from '@/lib/dates';
import type { MoodEntry } from '@/types';

export interface WeeklyReflection {
  /** Short, kind sentences written from the user's real check-ins and steps. Empty if there is nothing yet. */
  lines: string[];
}

function dayKeys(today: Date, fromDaysAgo: number, toDaysAgo: number): Set<string> {
  const keys = new Set<string>();
  for (let i = fromDaysAgo; i >= toDaysAgo; i--) {
    keys.add(toLocalDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)));
  }
  return keys;
}

const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function weekdayName(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long' });
}

/**
 * Turns the last 7 days into a few warm sentences instead of numbers.
 * Only uses what really happened. It never guesses, diagnoses or invents progress,
 * and it never scolds the user for days they missed.
 */
export function weeklyReflection(
  entries: MoodEntry[],
  stepsCompleted: number | null,
  companionName: string,
  today: Date = new Date(),
): WeeklyReflection {
  const thisWeekKeys = dayKeys(today, 6, 0);
  const lastWeekKeys = dayKeys(today, 13, 7);
  const thisWeek = entries.filter((e) => thisWeekKeys.has(e.entryDate));
  const lastWeek = entries.filter((e) => lastWeekKeys.has(e.entryDate));
  const steps = stepsCompleted ?? 0;
  const lines: string[] = [];

  if (thisWeek.length === 0 && steps === 0) return { lines };

  // How often they checked in.
  if (thisWeek.length >= 5) {
    lines.push('You checked in with yourself on most days this week. That steady habit matters.');
  } else if (thisWeek.length >= 3) {
    lines.push('You made time to check in with yourself on a few days this week.');
  } else if (thisWeek.length > 0) {
    lines.push('You paused to check in with yourself this week. Every check-in is a small act of care.');
  }

  // How the week felt, compared with the one before when there is enough to compare.
  if (thisWeek.length > 0) {
    const avg = average(thisWeek.map((e) => e.moodScore));
    if (thisWeek.length >= 2 && lastWeek.length >= 2) {
      const diff = avg - average(lastWeek.map((e) => e.moodScore));
      if (diff >= 0.5) lines.push('Your days felt a little lighter than the week before.');
      else if (diff <= -0.5)
        lines.push(`This week felt heavier than last. Harder weeks pass, and ${companionName} is here if you want to talk.`);
      else lines.push('Your mood stayed fairly steady compared with last week.');
    } else if (avg >= 4) {
      lines.push('Many of your days felt good.');
    } else if (avg <= 2) {
      lines.push(`It sounds like this has been a tough week. You don't have to carry it alone; ${companionName} is here to listen.`);
    } else if (thisWeek.length >= 2) {
      lines.push('Your week had a mix of ups and downs, which is completely normal.');
    }

    // Name a brighter day, only when there clearly was one.
    if (thisWeek.length >= 3) {
      const best = Math.max(...thisWeek.map((e) => e.moodScore));
      const bestDays = thisWeek.filter((e) => e.moodScore === best);
      if (best >= 4 && bestDays.length === 1) {
        lines.push(`${weekdayName(bestDays[0].entryDate)} seemed to be one of your brighter days.`);
      }
    }
  }

  // Small daily steps. Nothing is said about steps that were not done.
  if (steps >= 10) lines.push('You stayed consistent with your small daily steps.');
  else if (steps >= 4) lines.push('You made room for several small steps for yourself.');
  else if (steps > 0) lines.push('You took a few small steps for yourself, and they count.');

  return { lines };
}
