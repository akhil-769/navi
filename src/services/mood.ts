import { requireSupabase } from '@/lib/supabase';
import type { MoodEntry, MoodScore } from '@/types';

interface MoodRow {
  id: string;
  mood_score: number;
  note: string | null;
  entry_date: string;
  created_at: string;
}

const COLUMNS = 'id, mood_score, note, entry_date, created_at';

function fromRow(r: MoodRow): MoodEntry {
  return {
    id: r.id,
    moodScore: r.mood_score as MoodScore,
    note: r.note,
    entryDate: r.entry_date,
    createdAt: r.created_at,
  };
}

/** The user's most recent check-ins, newest first. RLS limits results to the signed-in user. */
export async function fetchMoodEntries(limit: number): Promise<MoodEntry[]> {
  const { data, error } = await requireSupabase()
    .from('mood_entries')
    .select(COLUMNS)
    .order('entry_date', { ascending: false })
    .limit(limit)
    .returns<MoodRow[]>();
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

/**
 * Saves the check-in for the given local date. There is one primary check-in per day:
 * saving again the same day updates it (the database enforces uniqueness).
 */
export async function saveMoodEntry(
  userId: string,
  entry: { moodScore: MoodScore; note: string | null; entryDate: string },
): Promise<MoodEntry> {
  const note = entry.note?.trim() ? entry.note.trim() : null;
  const { data, error } = await requireSupabase()
    .from('mood_entries')
    .upsert(
      { user_id: userId, mood_score: entry.moodScore, note, entry_date: entry.entryDate },
      { onConflict: 'user_id,entry_date' },
    )
    .select(COLUMNS)
    .single<MoodRow>();
  if (error) throw error;
  return fromRow(data);
}
