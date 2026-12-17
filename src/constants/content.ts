import type { CompanionStyle, MoodScore } from '@/types';

/** Gentle daily messages for the home screen. One is picked per day. */
export const DAILY_MESSAGES = [
  "Take today one step at a time. You don't have to figure everything out at once.",
  'Small moments count. Notice one good thing today, however tiny.',
  "It's okay to go slowly. Rest is part of moving forward.",
  "You're allowed to feel how you feel. There's no right way to have a day.",
  'A few deep breaths can be a small reset whenever you need one.',
  'Be as kind to yourself today as you would be to a good friend.',
  'Not every day needs to be productive. Some days are just for getting through.',
  'Checking in with yourself is already a caring thing to do.',
];

export const MOODS: { score: MoodScore; label: string; icon: string }[] = [
  { score: 1, label: 'Very Low', icon: 'rainy-outline' },
  { score: 2, label: 'Low', icon: 'cloudy-outline' },
  { score: 3, label: 'Okay', icon: 'partly-sunny-outline' },
  { score: 4, label: 'Good', icon: 'sunny-outline' },
  { score: 5, label: 'Very Good', icon: 'sparkles-outline' },
];

export const DEFAULT_COMPANION_NAME = 'NaVi';

/** The three ways the companion can talk. The server holds the matching AI instructions. */
export const COMPANION_STYLES: { value: CompanionStyle; label: string; description: string; icon: string }[] = [
  {
    value: 'friend',
    label: 'Friend',
    description: 'Casual and warm, like chatting with a close friend who really gets you.',
    icon: 'happy-outline',
  },
  {
    value: 'supporter',
    label: 'Supporter',
    description: 'Encouraging and practical. Notices your efforts and helps you find a small next step.',
    icon: 'trophy-outline',
  },
  {
    value: 'guide',
    label: 'Calm guide',
    description:
      'Thoughtful and reflective, like talking to a counsellor. Listens closely, asks gentle questions and helps you untangle your thoughts.',
    icon: 'leaf-outline',
  },
];

export const COMPANION_STYLE_NOTE =
  'Whatever style you choose, your companion is an AI, not a therapist or doctor. You can change this any time in Profile.';

export const INTEREST_OPTIONS = [
  'Music',
  'Reading',
  'Nature',
  'Fitness',
  'Art',
  'Cooking',
  'Movies',
  'Writing',
  'Games',
  'Travel',
  'Mindfulness',
  'Technology',
];

export const DISCLAIMER =
  'NaVi is a supportive companion, not a therapist, doctor or medical service. It cannot diagnose conditions or replace professional help.';

export const MOOD_SCORE_DISCLAIMER =
  'This is a personal reflection indicator based on your own check-ins. It is not a medical measurement.';
