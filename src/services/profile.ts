import { requireSupabase } from '@/lib/supabase';
import { normalizeStyle } from '@/constants/content';
import { cleanOccupationDetails, GENDERS, GOALS, PROFESSIONS } from '@/constants/profileOptions';
import type { ChatPrefs, Gender, GoalId, HumorStyle, NotificationPreferences, Profession, Profile } from '@/types';

/** Database row shape (snake_case, as stored in Postgres). Phase 8 fields are missing on older servers. */
interface ProfileRow {
  id: string;
  name: string;
  age: number;
  profession: string;
  interests: string[];
  consent_at: string | null;
  onboarding_completed: boolean;
  companion_name: string;
  companion_style: string;
  full_name?: string | null;
  gender?: string | null;
  city?: string | null;
  country?: string | null;
  preferred_language?: string | null;
  occupation_details?: Record<string, unknown> | null;
  goals?: string[] | null;
  memory_enabled?: boolean | null;
  humor_style?: string | null;
  script_pref?: string | null;
  slang_level?: string | null;
  mild_swearing?: boolean | null;
  roasting?: boolean | null;
  voice_cues_enabled?: boolean | null;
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

const LEGACY_PROFILE_COLUMNS =
  'id, name, age, profession, interests, consent_at, onboarding_completed, companion_name, companion_style';
const PHASE8_COLUMNS = `${LEGACY_PROFILE_COLUMNS}, full_name, gender, city, country, preferred_language, occupation_details, goals`;
const PHASE9_COLUMNS = `${PHASE8_COLUMNS}, memory_enabled`;
const PHASE12_COLUMNS = `${PHASE9_COLUMNS}, humor_style`;
const PROFILE_COLUMNS = `${PHASE12_COLUMNS}, script_pref, slang_level, mild_swearing, roasting, voice_cues_enabled`;
const HUMOR_STYLES = new Set<string>(['gentle', 'witty', 'dark']);
/** Columns the server understood last time, so older servers keep working until they are updated. */
let workingColumns = PROFILE_COLUMNS;

const GENDER_VALUES = new Set<string>(GENDERS.map((g) => g.value));
const GOAL_VALUES = new Set<string>(GOALS.map((g) => g.id));

function fromRow(row: ProfileRow): Profile {
  const profession = (PROFESSIONS as string[]).includes(row.profession) ? (row.profession as Profession) : 'other';
  const details: Record<string, string> = {};
  for (const [k, v] of Object.entries(row.occupation_details ?? {})) if (typeof v === 'string') details[k] = v;
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    fullName: row.full_name ?? null,
    gender: row.gender && GENDER_VALUES.has(row.gender) ? (row.gender as Gender) : null,
    city: row.city ?? null,
    country: row.country ?? null,
    preferredLanguage: row.preferred_language || 'English',
    profession,
    occupationDetails: details,
    goals: (row.goals ?? []).filter((g): g is GoalId => GOAL_VALUES.has(g)),
    interests: row.interests ?? [],
    consentAt: row.consent_at,
    onboardingCompleted: row.onboarding_completed,
    companionName: row.companion_name,
    companionStyle: normalizeStyle(row.companion_style),
    memoryEnabled: row.memory_enabled ?? false,
    humorStyle: row.humor_style && HUMOR_STYLES.has(row.humor_style) ? (row.humor_style as HumorStyle) : 'witty',
    chatPrefs: {
      scriptPref: (['auto', 'telugu', 'tenglish', 'english'] as const).find((v) => v === row.script_pref) ?? 'auto',
      slangLevel: (['none', 'light', 'full'] as const).find((v) => v === row.slang_level) ?? 'light',
      mildSwearing: row.mild_swearing === true,
      roasting: row.roasting !== false,
      voiceCues: row.voice_cues_enabled === true,
    },
  };
}

const blankToNull = (v: string | null) => (v && v.trim() ? v.trim() : null);

/** Returns the signed-in user's profile, or null if onboarding has not been completed yet. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const query = (columns: string) =>
    requireSupabase().from('profiles').select(columns).eq('id', userId).maybeSingle<ProfileRow>();
  // A server that has not been updated yet still works, with the parts it has.
  workingColumns = PROFILE_COLUMNS;
  let result = await query(PROFILE_COLUMNS);
  for (const columns of [PHASE12_COLUMNS, PHASE9_COLUMNS, PHASE8_COLUMNS, LEGACY_PROFILE_COLUMNS]) {
    if (!isMissingColumn(result.error)) break;
    workingColumns = columns;
    result = await query(columns);
  }
  const { data, error } = result;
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
      full_name: blankToNull(p.fullName),
      gender: p.gender,
      city: blankToNull(p.city),
      country: blankToNull(p.country),
      preferred_language: p.preferredLanguage,
      profession: p.profession,
      occupation_details: cleanOccupationDetails(p.profession, p.occupationDetails),
      goals: p.goals,
      interests: p.interests,
      consent_at: p.consentAt,
      onboarding_completed: p.onboardingCompleted,
      companion_name: p.companionName.trim(),
      companion_style: p.companionStyle,
    })
    .select(workingColumns)
    .single<ProfileRow>();
  if (isMissingColumn(error)) {
    throw new Error("NaVi's server needs a quick update before it can save this. Please try again later.");
  }
  if (error) throw error;
  return fromRow(data);
}

/** Switches memory on or off. Turning it off does not delete what is already remembered. */
export async function setMemoryEnabled(userId: string, enabled: boolean): Promise<void> {
  const { error } = await requireSupabase().from('profiles').update({ memory_enabled: enabled }).eq('id', userId);
  if (isMissingColumn(error)) throw new Error("NaVi's server needs a quick update before memory can be changed.");
  if (error) throw error;
}

/** Changes how the companion jokes with this person. */
/** Saves part of how the companion talks to this person (Phase 14). */
export async function setChatPrefs(userId: string, patch: Partial<ChatPrefs>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.scriptPref) row.script_pref = patch.scriptPref;
  if (patch.slangLevel) row.slang_level = patch.slangLevel;
  if (patch.mildSwearing !== undefined) row.mild_swearing = patch.mildSwearing;
  if (patch.roasting !== undefined) row.roasting = patch.roasting;
  if (patch.voiceCues !== undefined) row.voice_cues_enabled = patch.voiceCues;
  const { error } = await requireSupabase().from('profiles').update(row).eq('id', userId);
  if (isMissingColumn(error)) throw new Error("NaVi's server needs a quick update before this can be changed.");
  if (error) throw error;
}

export async function setHumorStyle(userId: string, style: HumorStyle): Promise<void> {
  const { error } = await requireSupabase().from('profiles').update({ humor_style: style }).eq('id', userId);
  if (isMissingColumn(error)) throw new Error("NaVi's server needs a quick update before humour can be changed.");
  if (error) throw error;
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
