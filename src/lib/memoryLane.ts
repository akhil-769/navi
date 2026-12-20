import { MOODS } from '@/constants/content';
import { toLocalDateKey } from '@/lib/dates';
import type { Memory, MoodEntry } from '@/types';

export interface MonthRange {
  /** First day of the month, local time. */
  start: Date;
  /** YYYY-MM-DD of the first day, and of the first day of the next month (exclusive). */
  fromKey: string;
  toKey: string;
  label: string;
  shortLabel: string;
}

export function monthRange(offset: number, today: Date = new Date()): MonthRange {
  const start = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const next = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  return {
    start,
    fromKey: toLocalDateKey(start),
    toKey: toLocalDateKey(next),
    label: start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    shortLabel: start.toLocaleDateString(undefined, { month: 'long' }),
  };
}

/** Early in the month, Memory Lane looks back on the month that just ended. */
export const defaultMonthOffset = (today: Date = new Date()) => (today.getDate() <= 7 ? -1 : 0);

export interface MemoryLaneData {
  month: MonthRange;
  previousMonth: MonthRange;
  moods: MoodEntry[];
  previousMoods: MoodEntry[];
  stepsDone: number;
  memories: Memory[];
  companionName: string;
  isCurrentMonth: boolean;
}

export interface MemoryLane {
  hasData: boolean;
  lines: string[];
  learned: string[];
  answers: { date: string; question: string | null; answer: string }[];
}

const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function dayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

/**
 * A month told as a short, kind story, from real data only: check-ins, the mood words,
 * sleep and stress, small steps, what the companion learned and the user's own words.
 * It never shows scores and never scolds the user for quiet stretches.
 */
export function buildMemoryLane(d: MemoryLaneData): MemoryLane {
  const lines: string[] = [];
  const moods = d.moods;
  const soFar = d.isCurrentMonth ? ' so far' : '';

  if (moods.length >= 20) lines.push(`You checked in with yourself on most days this month${soFar}.`);
  else if (moods.length >= 8) lines.push(`You checked in with yourself regularly this month${soFar}.`);
  else if (moods.length >= 3) lines.push(`You paused to check in with yourself on a handful of days.`);
  else if (moods.length > 0) lines.push(`You checked in with yourself once or twice. Every check-in counts.`);

  if (moods.length >= 3) {
    // The most common mood word (ties go to the brighter one, kindly).
    const counts = new Map<number, number>();
    for (const m of moods) counts.set(m.moodScore, (counts.get(m.moodScore) ?? 0) + 1);
    const [common, times] = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    if (times >= 2 && times / moods.length >= 0.4) {
      const word = MOODS.find((m) => m.score === common)!;
      lines.push(`Most days felt ${word.label.toLowerCase()} ${word.emoji}`);
    } else {
      lines.push('Your days had a mix of moods, which is completely normal.');
    }

    if (d.previousMoods.length >= 3) {
      const diff = average(moods.map((m) => m.moodScore)) - average(d.previousMoods.map((m) => m.moodScore));
      if (diff >= 0.4) lines.push(`Overall, this month felt lighter than ${d.previousMonth.shortLabel}.`);
      else if (diff <= -0.4)
        lines.push(
          `This month felt heavier than ${d.previousMonth.shortLabel}. That's okay. ${d.companionName} is here whenever you want to talk.`,
        );
      else lines.push(`Your mood stayed fairly steady compared with ${d.previousMonth.shortLabel}.`);
    }

    const best = Math.max(...moods.map((m) => m.moodScore));
    if (best >= 4) {
      const day = [...moods].sort((a, b) => a.entryDate.localeCompare(b.entryDate)).find((m) => m.moodScore === best)!;
      lines.push(`${dayLabel(day.entryDate)} was one of your brightest days.`);
    }
  }

  const slept = moods.filter((m) => m.sleepQuality !== null);
  if (slept.length >= 3) {
    const well = slept.filter((m) => m.sleepQuality === 3).length / slept.length;
    const poorly = slept.filter((m) => m.sleepQuality === 1).length / slept.length;
    if (well >= 0.5) lines.push('You slept well on many nights.');
    else if (poorly >= 0.5) lines.push('Sleep was hard on a lot of nights. Small wind-down habits may help.');
  }
  const stressed = moods.filter((m) => m.stress !== null);
  if (stressed.length >= 3) {
    const high = stressed.filter((m) => m.stress === 3).length / stressed.length;
    const calm = stressed.filter((m) => m.stress === 1).length / stressed.length;
    if (high >= 0.5) lines.push('Stress came up a lot. Be gentle with yourself about that.');
    else if (calm >= 0.5) lines.push('Many of your days felt calm.');
  }

  if (d.stepsDone >= 30) lines.push('You kept up your small daily steps. That kind of steadiness adds up.');
  else if (d.stepsDone >= 10) lines.push('You took many small steps for yourself.');
  else if (d.stepsDone > 0) lines.push('You took a few small steps for yourself, and they count.');

  const answers = moods
    .filter((m) => m.reflectionAnswer)
    .sort((a, b) => b.entryDate.localeCompare(a.entryDate))
    .slice(0, 3)
    .map((m) => ({ date: dayLabel(m.entryDate), question: m.reflectionQuestion, answer: m.reflectionAnswer! }));

  const learned = d.memories.map((m) => m.content);
  return { hasData: lines.length > 0 || learned.length > 0 || answers.length > 0, lines, learned, answers };
}
