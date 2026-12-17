import { requireSupabase } from '@/lib/supabase';

/** One day's activity as stored in the database and in the on-phone cache. */
export interface ActivityItem {
  templateId: string;
  text: string;
  completed: boolean;
  completedAt: string | null;
}

interface ActivityRow {
  template_id: string;
  activity_text: string;
  completed: boolean;
  completed_at: string | null;
}

/** The activities saved for one local date, in a stable order. */
export async function fetchDay(dateKey: string): Promise<ActivityItem[]> {
  const { data, error } = await requireSupabase()
    .from('daily_activities')
    .select('template_id, activity_text, completed, completed_at')
    .eq('activity_date', dateKey)
    .order('created_at', { ascending: true })
    .order('template_id', { ascending: true })
    .returns<ActivityRow[]>();
  if (error) throw error;
  return (data ?? []).map((r) => ({
    templateId: r.template_id,
    text: r.activity_text,
    completed: r.completed,
    completedAt: r.completed_at,
  }));
}

/**
 * Creates or updates a day's activities. Idempotent: running it twice gives the same result,
 * which makes it safe to retry after being offline.
 */
export async function upsertDay(userId: string, dateKey: string, items: ActivityItem[]): Promise<void> {
  if (items.length === 0) return;
  const { error } = await requireSupabase()
    .from('daily_activities')
    .upsert(
      items.map((i) => ({
        user_id: userId,
        activity_date: dateKey,
        template_id: i.templateId,
        activity_text: i.text,
        completed: i.completed,
        completed_at: i.completed ? i.completedAt : null,
      })),
      { onConflict: 'user_id,activity_date,template_id' },
    );
  if (error) throw error;
}

/** Number of activities completed on the 6 days before `dateKey` (for the weekly summary). */
export async function countCompletedBefore(dateKey: string, fromDateKey: string): Promise<number> {
  const { count, error } = await requireSupabase()
    .from('daily_activities')
    .select('id', { count: 'exact', head: true })
    .eq('completed', true)
    .gte('activity_date', fromDateKey)
    .lt('activity_date', dateKey);
  if (error) throw error;
  return count ?? 0;
}
