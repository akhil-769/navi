/** Shared app types. These mirror the Supabase tables created in Phase 2. */

export type Profession = 'student' | 'working_professional' | 'homemaker' | 'other';

export const PROFESSION_LABELS: Record<Profession, string> = {
  student: 'Student',
  working_professional: 'Working Professional',
  homemaker: 'Homemaker',
  other: 'Other',
};

/** How the AI companion talks. */
export type CompanionStyle = 'listener' | 'motivator' | 'companion' | 'coach' | 'mindfulness';

export interface Profile {
  id: string;
  name: string;
  age: number;
  profession: Profession;
  qualification: string | null;
  designation: string | null;
  interests: string[];
  consentAt: string | null;
  onboardingCompleted: boolean;
  /** Name the user chose for their companion (default "NaVi"). */
  companionName: string;
  companionStyle: CompanionStyle;
}

/** 1 = Difficult, 2 = Low, 3 = Okay, 4 = Good, 5 = Great */
export type MoodScore = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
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
