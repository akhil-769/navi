import { requireSupabase } from '@/lib/supabase';
import type { Level, MoodEntry, MoodScore, WellnessCheck, YesterdaySteps } from '@/types';

interface MoodRow {
  id: string;
  mood_score: number;
  note: string | null;
  entry_date: string;
  created_at: string;
  energy?: number | null;
  sleep_quality?: number | null;
  stress?: number | null;
  yesterday_steps?: string | null;
  reflection_question?: string | null;
  reflection_answer?: string | null;
}

const LEGACY_COLUMNS = 'id, mood_score, note, entry_date, created_at';
const COLUMNS = `${LEGACY_COLUMNS}, energy, sleep_quality, stress, yesterday_steps, reflection_question, reflection_answer`;
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703' || e?.code === 'PGRST204';

const level = (v: number | null | undefined): Level | null => (v === 1 || v === 2 || v === 3 ? v : null);
const STEPS = new Set(['yes', 'some', 'not_yet']);

export const EMPTY_WELLNESS: WellnessCheck = {
  energy: null,
  sleepQuality: null,
  stress: null,
  yesterdaySteps: null,
  reflectionQuestion: null,
  reflectionAnswer: null,
};

function fromRow(r: MoodRow): MoodEntry {
  return {
    id: r.id,
    moodScore: r.mood_score as MoodScore,
    note: r.note,
    entryDate: r.entry_date,
    createdAt: r.created_at,
    energy: level(r.energy),
    sleepQuality: level(r.sleep_quality),
    stress: level(r.stress),
    yesterdaySteps: r.yesterday_steps && STEPS.has(r.yesterday_steps) ? (r.yesterday_steps as YesterdaySteps) : null,
    reflectionQuestion: r.reflection_question ?? null,
    reflectionAnswer: r.reflection_answer ?? null,
  };
}

/** The user's most recent check-ins, newest first. RLS limits results to the signed-in user. */
export async function fetchMoodEntries(limit: number): Promise<MoodEntry[]> {
  const query = (columns: string) =>
    requireSupabase()
      .from('mood_entries')
      .select(columns)
      .order('entry_date', { ascending: false })
      .limit(limit)
      .returns<MoodRow[]>();
  let { data, error } = await query(COLUMNS);
  // A server that has not been updated yet still works, with mood and notes only.
  if (isMissingColumn(error)) ({ data, error } = await query(LEGACY_COLUMNS));
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

/** Check-ins with fromKey <= entry_date < toKey (YYYY-MM-DD), oldest first. */
export async function fetchMoodBetween(fromKey: string, toKey: string): Promise<MoodEntry[]> {
  const query = (columns: string) =>
    requireSupabase()
      .from('mood_entries')
      .select(columns)
      .gte('entry_date', fromKey)
      .lt('entry_date', toKey)
      .order('entry_date', { ascending: true })
      .returns<MoodRow[]>();
  let { data, error } = await query(COLUMNS);
  if (isMissingColumn(error)) ({ data, error } = await query(LEGACY_COLUMNS));
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

const clean = (v: string | null, max: number) => (v?.trim() ? v.trim().slice(0, max) : null);

/**
 * Saves the check-in for the given local date. There is one primary check-in per day:
 * saving again the same day updates it (the database enforces uniqueness).
 * The wellness questions are all optional; an unanswered one is saved as empty.
 */
export async function saveMoodEntry(
  userId: string,
  entry: { moodScore: MoodScore; note: string | null; entryDate: string; wellness: WellnessCheck },
): Promise<MoodEntry> {
  const w = entry.wellness;
  const answer = clean(w.reflectionAnswer, 500);
  const base = {
    user_id: userId,
    mood_score: entry.moodScore,
    note: clean(entry.note, 1000),
    entry_date: entry.entryDate,
  };
  const save = (row: Record<string, unknown>, columns: string) =>
    requireSupabase()
      .from('mood_entries')
      .upsert(row, { onConflict: 'user_id,entry_date' })
      .select(columns)
      .single<MoodRow>();
  let { data, error } = await save(
    {
      ...base,
      energy: w.energy,
      sleep_quality: w.sleepQuality,
      stress: w.stress,
      yesterday_steps: w.yesterdaySteps,
      // The question is only kept when it was answered, so the answer always has its context.
      reflection_question: answer ? clean(w.reflectionQuestion, 200) : null,
      reflection_answer: answer,
    },
    COLUMNS,
  );
  if (isMissingColumn(error)) {
    const anyWellness = Object.values(w).some((v) => v !== null && v !== '');
    if (anyWellness) throw new Error("NaVi's server needs a quick update before it can save these answers.");
    ({ data, error } = await save(base, LEGACY_COLUMNS));
  }
  if (error) throw error;
  return fromRow(data!);
}
