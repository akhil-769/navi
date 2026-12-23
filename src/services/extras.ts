import { requireSupabase } from '@/lib/supabase';

/**
 * Home screen extras written by the AI on the server (the `daily-extras` Edge Function):
 * a joke of the day and a weekly reflection. Both are saved on the server, so they are made at
 * most once a day. Failures return null: Home simply shows its calm, built-in text instead.
 */
async function ask(body: Record<string, string>): Promise<string | null> {
  try {
    const { data, error } = await requireSupabase().functions.invoke('daily-extras', { body });
    if (error) return null;
    const content = (data as { content?: unknown } | null)?.content;
    return typeof content === 'string' && content.trim() ? content.trim() : null;
  } catch {
    return null;
  }
}

/** Today's joke, written for this person. `dateKey` is the phone's local date (YYYY-MM-DD). */
export function fetchJokeOfDay(dateKey: string): Promise<string | null> {
  return ask({ kind: 'joke', date: dateKey });
}

/** This week's reflection (Monday to Sunday, local), or null when there is too little to reflect on. */
export function fetchWeeklyReflection(weekStartKey: string): Promise<string | null> {
  return ask({ kind: 'reflection', weekStart: weekStartKey });
}
