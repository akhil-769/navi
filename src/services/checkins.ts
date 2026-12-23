import { requireSupabase } from '@/lib/supabase';

/** A mood check-in the person chose to save (Phase 14). RLS: only their own. */
export type CheckInMood = 'good' | 'okay' | 'low' | 'stressed' | 'tired' | 'unsaid';
export interface SavedCheckIn {
  id: string;
  mood: CheckInMood;
  note: string | null;
  createdAt: string;
}

interface Row {
  id: string;
  mood: CheckInMood;
  note: string | null;
  created_at: string;
}

export async function saveCheckIn(mood: CheckInMood, note: string | null): Promise<void> {
  const clean = note?.trim().slice(0, 200) || null;
  const { error } = await requireSupabase().from('voice_checkins').insert({ mood, note: clean });
  if (error) throw error;
}

export async function listCheckIns(limit = 100): Promise<SavedCheckIn[]> {
  const { data, error } = await requireSupabase()
    .from('voice_checkins')
    .select('id, mood, note, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)
    .returns<Row[]>();
  if (error) throw error;
  return (data ?? []).map((r) => ({ id: r.id, mood: r.mood, note: r.note, createdAt: r.created_at }));
}

export async function deleteCheckIn(id: string): Promise<void> {
  const { error } = await requireSupabase().from('voice_checkins').delete().eq('id', id);
  if (error) throw error;
}

/** Deletes every saved check-in (RLS limits this to the signed-in person's own). */
export async function deleteAllCheckIns(): Promise<void> {
  const { error } = await requireSupabase().from('voice_checkins').delete().not('id', 'is', null);
  if (error) throw error;
}
