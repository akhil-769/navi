import { requireSupabase } from '@/lib/supabase';
import { normalizeStyle } from '@/constants/content';
import type { NotificationPreferences, Profession, Profile } from '@/types';

/** Database row shapes (snake_case, as stored in Postgres). */
interface ProfileRow {
  id: string;
  name: string;
  age: number;
  profession: Profession;
  qualification: string | null;
  designation: string | null;
  interests: string[];
  consent_at: string | null;
  onboarding_completed: boolean;
  companion_name: string;
  companion_style: string;
}

interface NotificationPrefsRow {
  enabled: boolean;
  reminder_time: string; // "HH:MM:SS"
  morning_enabled?: boolean;
  morning_time?: string;
}

const PREFS_COLUMNS = 'enabled, reminder_time, morning_enabled, morning_time';
/** Before the Phase 7 migration the table had no morning columns. */
const LEGACY_PREFS_COLUMNS = 'enabled, reminder_time';
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703' || e?.code === 'PGRST204';

function toPrefs(row: NotificationPrefsRow): NotificationPreferences {
  return {
    enabled: row.enabled,
    reminderTime: row.reminder_time.slice(0, 5),
    morningEnabled: row.morning_enabled ?? false,
    morningTime: (row.morning_time ?? '08:00').slice(0, 5),
  };
}

const PROFILE_COLUMNS =
  'id, name, age, profession, qualification, designation, interests, consent_at, onboarding_completed, companion_name, companion_style';

function fromRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    profession: row.profession,
    qualification: row.qualification,
    designation: row.designation,
    interests: row.interests ?? [],
    consentAt: row.consent_at,
    onboardingCompleted: row.onboarding_completed,
    companionName: row.companion_name,
    companionStyle: normalizeStyle(row.companion_style),
  };
}

/** Returns the signed-in user's profile, or null if onboarding has not been completed yet. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle<ProfileRow>();
  if (error) throw error;
  return data ? fromRow(data) : null;
}

/** Creates or updates the user's profile. RLS guarantees a user can only write their own row. */
export async function saveProfile(userId: string, p: Omit<Profile, 'id'>): Promise<Profile> {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .upsert({
      id: userId,
      name: p.name.trim(),
      age: p.age,
      profession: p.profession,
      qualification: p.qualification,
      designation: p.designation,
      interests: p.interests,
      consent_at: p.consentAt,
      onboarding_completed: p.onboardingCompleted,
      companion_name: p.companionName.trim(),
      companion_style: p.companionStyle,
    })
    .select(PROFILE_COLUMNS)
    .single<ProfileRow>();
  if (error) throw error;
  return fromRow(data);
}

export async function fetchNotificationPrefs(userId: string): Promise<NotificationPreferences | null> {
  const query = (columns: string) =>
    requireSupabase()
      .from('notification_preferences')
      .select(columns)
      .eq('user_id', userId)
      .maybeSingle<NotificationPrefsRow>();
  let { data, error } = await query(PREFS_COLUMNS);
  // A server that has not been updated yet still works, just without the morning nudge.
  if (isMissingColumn(error)) ({ data, error } = await query(LEGACY_PREFS_COLUMNS));
  if (error) throw error;
  return data ? toPrefs(data) : null;
}

export async function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPreferences,
): Promise<NotificationPreferences> {
  const save = (row: Record<string, unknown>, columns: string) =>
    requireSupabase()
      .from('notification_preferences')
      .upsert({ user_id: userId, ...row }, { onConflict: 'user_id' })
      .select(columns)
      .single<NotificationPrefsRow>();
  const base = { enabled: prefs.enabled, reminder_time: prefs.reminderTime };
  let { data, error } = await save(
    { ...base, morning_enabled: prefs.morningEnabled, morning_time: prefs.morningTime },
    PREFS_COLUMNS,
  );
  if (isMissingColumn(error)) {
    if (prefs.morningEnabled) {
      throw new Error('Morning reminders need a quick server update. Please try again later.');
    }
    ({ data, error } = await save(base, LEGACY_PREFS_COLUMNS));
  }
  if (error) throw error;
  return toPrefs(data!);
}
