import { requireSupabase } from '@/lib/supabase';
import type { CompanionStyle, NotificationPreferences, Profession, Profile } from '@/types';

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
  companion_style: CompanionStyle;
}

interface NotificationPrefsRow {
  enabled: boolean;
  reminder_time: string; // "HH:MM:SS"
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
    companionStyle: row.companion_style,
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
  const { data, error } = await requireSupabase()
    .from('notification_preferences')
    .select('enabled, reminder_time')
    .eq('user_id', userId)
    .maybeSingle<NotificationPrefsRow>();
  if (error) throw error;
  return data ? { enabled: data.enabled, reminderTime: data.reminder_time.slice(0, 5) } : null;
}

export async function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPreferences,
): Promise<NotificationPreferences> {
  const { data, error } = await requireSupabase()
    .from('notification_preferences')
    .upsert(
      { user_id: userId, enabled: prefs.enabled, reminder_time: prefs.reminderTime },
      { onConflict: 'user_id' },
    )
    .select('enabled, reminder_time')
    .single<NotificationPrefsRow>();
  if (error) throw error;
  return { enabled: data.enabled, reminderTime: data.reminder_time.slice(0, 5) };
}
