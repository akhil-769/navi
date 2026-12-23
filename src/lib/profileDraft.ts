import { DEFAULT_COMPANION_NAME } from '@/constants/content';
import { validateAge, validateCompanionName, validateName, validateOptionalText } from '@/lib/validation';
import { DEFAULT_CHAT_PREFS, type CompanionStyle, type Gender, type GoalId, type Profession, type Profile } from '@/types';

/** Everything the profile forms edit, as typed by the user (age is still text). */
export interface ProfileDraft {
  name: string;
  fullName: string;
  age: string;
  gender: Gender | null;
  city: string;
  country: string;
  preferredLanguage: string;
  profession: Profession | null;
  occupationDetails: Record<string, string>;
  goals: GoalId[];
  interests: string[];
  companionName: string;
  companionStyle: CompanionStyle;
}

export type DraftErrors = Partial<Record<'name' | 'age' | 'fullName' | 'city' | 'country' | 'companionName' | 'profession', string | null>>;

export function draftFromProfile(p?: Profile | null): ProfileDraft {
  return {
    name: p?.name ?? '',
    fullName: p?.fullName ?? '',
    age: p ? String(p.age) : '',
    gender: p?.gender ?? null,
    city: p?.city ?? '',
    country: p?.country ?? '',
    preferredLanguage: p?.preferredLanguage ?? 'English',
    profession: p?.profession ?? null,
    occupationDetails: p?.occupationDetails ?? {},
    goals: p?.goals ?? [],
    interests: p?.interests ?? [],
    companionName: p?.companionName ?? DEFAULT_COMPANION_NAME,
    companionStyle: p?.companionStyle ?? 'listener',
  };
}

export function validateAbout(d: ProfileDraft): DraftErrors {
  return {
    name: validateName(d.name),
    age: validateAge(d.age),
    fullName: validateOptionalText(d.fullName, 80),
    city: validateOptionalText(d.city, 60),
    country: validateOptionalText(d.country, 60),
  };
}

export function validateDraft(d: ProfileDraft): DraftErrors {
  return {
    ...validateAbout(d),
    companionName: validateCompanionName(d.companionName),
    profession: d.profession ? null : 'Please choose the option that fits best.',
  };
}

export const hasErrors = (e: DraftErrors) => Object.values(e).some(Boolean);

export function draftToProfile(
  d: ProfileDraft,
  extra: {
    consentAt: string | null;
    onboardingCompleted: boolean;
    memoryEnabled: boolean;
    humorStyle?: Profile['humorStyle'];
    chatPrefs?: Profile['chatPrefs'];
  },
): Omit<Profile, 'id'> {
  return {
    name: d.name.trim(),
    fullName: d.fullName.trim() || null,
    age: Number(d.age),
    gender: d.gender,
    city: d.city.trim() || null,
    country: d.country.trim() || null,
    preferredLanguage: d.preferredLanguage,
    profession: d.profession ?? 'other',
    occupationDetails: d.occupationDetails,
    goals: d.goals,
    interests: d.interests,
    companionName: d.companionName.trim(),
    companionStyle: d.companionStyle,
    humorStyle: 'witty',
    chatPrefs: DEFAULT_CHAT_PREFS,
    ...extra,
  };
}
