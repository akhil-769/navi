/** Shared app types. These mirror the Supabase tables created in Phase 2. */

export type Profession =
  | 'student'
  | 'working_professional'
  | 'homemaker'
  | 'entrepreneur'
  | 'freelancer'
  | 'job_seeker'
  | 'retired'
  | 'other';

export type Gender = 'woman' | 'man' | 'non_binary' | 'prefer_not_say';

export type GoalId =
  | 'confidence'
  | 'stress'
  | 'routine'
  | 'focus'
  | 'communication'
  | 'positivity'
  | 'sleep'
  | 'overthinking';

/** How the AI companion talks. */
export type CompanionStyle = 'listener' | 'motivator' | 'companion' | 'coach' | 'mindfulness' | 'partner';

export type HumorStyle = 'gentle' | 'witty' | 'dark';

/** How the companion talks to this person (Phase 14). All adjustable in Profile. */
export interface ChatPrefs {
  /** auto = follow the script of each message. */
  scriptPref: 'auto' | 'telugu' | 'tenglish' | 'english';
  slangLevel: 'none' | 'light' | 'full';
  mildSwearing: boolean;
  roasting: boolean;
  /** Consent to simple voice cues (speed, volume, pauses) suggesting a mood check-in. */
  voiceCues: boolean;
}
export const DEFAULT_CHAT_PREFS: ChatPrefs = { scriptPref: 'auto', slangLevel: 'light', mildSwearing: false, roasting: true, voiceCues: false };

export interface Profile {
  id: string;
  age: number;
  /** What the companion calls the user. */
  name: string;
  fullName: string | null;
  gender: Gender | null;
  city: string | null;
  country: string | null;
  preferredLanguage: string;
  profession: Profession;
  /** Optional answers to the occupation questions (see constants/profileOptions). */
  occupationDetails: Record<string, string>;
  goals: GoalId[];
  interests: string[];
  consentAt: string | null;
  onboardingCompleted: boolean;
  /** Name the user chose for their companion (default "NaVi"). */
  companionName: string;
  companionStyle: CompanionStyle;
  /** Whether the companion may remember small things from chats (Phase 9). */
  memoryEnabled: boolean;
  /** How the companion jokes: gentle, witty, or dry and sarcastic (never about sensitive topics). */
  humorStyle: HumorStyle;
  chatPrefs: ChatPrefs;
}

export type MemoryKind = 'hobby' | 'work' | 'goal' | 'stress' | 'preference' | 'joke' | 'other';

/** A small, everyday thing the companion remembers. The user can see, edit and delete it. */
export interface Memory {
  id: string;
  kind: MemoryKind;
  content: string;
  /** 'chat' = noticed in a conversation; 'user' = added by the user. */
  source: 'chat' | 'user';
  createdAt: string;
}

/** 1 = Difficult, 2 = Low, 3 = Okay, 4 = Good, 5 = Great */
export type MoodScore = 1 | 2 | 3 | 4 | 5;

/** 1 = low / poorly / calm … 3 = good / well / a lot. */
export type Level = 1 | 2 | 3;
export type YesterdaySteps = 'yes' | 'some' | 'not_yet';

/** Optional extras of the daily wellness check, saved with the day's mood. */
export interface WellnessCheck {
  energy: Level | null;
  sleepQuality: Level | null;
  stress: Level | null;
  yesterdaySteps: YesterdaySteps | null;
  reflectionQuestion: string | null;
  reflectionAnswer: string | null;
}

export interface MoodEntry extends WellnessCheck {
  id: string;
  moodScore: MoodScore;
  note: string | null;
  /** Local calendar date, YYYY-MM-DD. */
  entryDate: string;
  createdAt: string;
}

export interface DailyActivity {
  id: string;
  templateId: string;
  text: string;
  activityDate: string;
  completed: boolean;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  /** Client-only state for optimistic sending. */
  status?: 'sending' | 'failed';
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
}

export interface NotificationPreferences {
  /** 🌙 Evening check-in ("Before you rest, how did today feel?"). */
  enabled: boolean;
  /** 24h time, HH:mm */
  reminderTime: string;
  /** 🌱 Morning nudge ("Here's today's small step"). */
  morningEnabled: boolean;
  /** 24h time, HH:mm */
  morningTime: string;
}
