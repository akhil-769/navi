import { requireSupabase } from '@/lib/supabase';
import type { Memory, MemoryKind } from '@/types';

interface MemoryRow {
  id: string;
  kind: MemoryKind;
  content: string;
  source: 'chat' | 'user';
  created_at: string;
}

const COLUMNS = 'id, kind, content, source, created_at';
const fromRow = (r: MemoryRow): Memory => ({
  id: r.id,
  kind: r.kind,
  content: r.content,
  source: r.source,
  createdAt: r.created_at,
});

/** Everything the companion remembers about the signed-in user (RLS: only their own). */
export async function listMemories(): Promise<Memory[]> {
  const { data, error } = await requireSupabase()
    .from('memories')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    .returns<MemoryRow[]>();
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

/** Memories created in a date range (for Memory Lane). `to` is exclusive. */
export async function listMemoriesBetween(fromIso: string, toIso: string): Promise<Memory[]> {
  const { data, error } = await requireSupabase()
    .from('memories')
    .select(COLUMNS)
    .gte('created_at', fromIso)
    .lt('created_at', toIso)
    .order('created_at', { ascending: true })
    .returns<MemoryRow[]>();
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

function explain(error: { code?: string; message?: string }): Error {
  if (error.code === '23505') return new Error('That is already on the list.');
  if (error.code === 'P0001') return new Error(error.message ?? 'Please remove a few memories first.');
  if (error.code === '23514') return new Error('Please keep it to one short line (up to 150 characters).');
  return new Error('That change was not saved. Please try again.');
}

export async function addMemory(kind: MemoryKind, content: string): Promise<Memory> {
  const { data, error } = await requireSupabase()
    .from('memories')
    .insert({ kind, content: content.replace(/\s+/g, ' ').trim() })
    .select(COLUMNS)
    .single<MemoryRow>();
  if (error) throw explain(error);
  return fromRow(data);
}

export async function updateMemory(id: string, kind: MemoryKind, content: string): Promise<Memory> {
  const { data, error } = await requireSupabase()
    .from('memories')
    .update({ kind, content: content.replace(/\s+/g, ' ').trim() })
    .eq('id', id)
    .select(COLUMNS)
    .single<MemoryRow>();
  if (error) throw explain(error);
  return fromRow(data);
}

export async function deleteMemory(id: string): Promise<void> {
  const { error } = await requireSupabase().from('memories').delete().eq('id', id);
  if (error) throw explain(error);
}

/** Permanently deletes everything the companion remembers about this user. */
export async function deleteAllMemories(userId: string): Promise<void> {
  const { error } = await requireSupabase().from('memories').delete().eq('user_id', userId);
  if (error) throw explain(error);
}
