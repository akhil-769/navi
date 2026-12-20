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

/** Happy Meter words, from hardest to brightest. Shown with a small emoji, never a number. */
export const MOODS: { score: MoodScore; label: string; emoji: string }[] = [
  { score: 1, label: 'Difficult', emoji: '😢' },
  { score: 2, label: 'Low', emoji: '😔' },
  { score: 3, label: 'Okay', emoji: '😐' },
  { score: 4, label: 'Good', emoji: '🙂' },
  { score: 5, label: 'Great', emoji: '😊' },
];

export const DEFAULT_COMPANION_NAME = 'NaVi';

/** The five ways the companion can support you. The server holds the matching AI instructions. */
export const COMPANION_STYLES: { value: CompanionStyle; label: string; description: string; icon: string }[] = [
  {
    value: 'listener',
    label: 'Calm Listener',
    description: 'Mostly listens. Lets you talk, reflects back what it hears and rarely gives advice unless you ask.',
    icon: 'ear-outline',
  },
  {
    value: 'motivator',
    label: 'Gentle Motivator',
    description: 'Warm and encouraging. Notices your efforts and helps you find one small next step.',
    icon: 'sunny-outline',
  },
  {
    value: 'companion',
    label: 'Thoughtful Companion',
    description: 'Easy and friendly, like talking with someone who knows you and is glad to hear from you.',
    icon: 'happy-outline',
  },
  {
    value: 'coach',
    label: 'Growth Coach',
    description: 'Focused on your goals. Helps you think things through and plan practical, doable steps.',
    icon: 'trending-up-outline',
  },
  {
    value: 'mindfulness',
    label: 'Mindfulness Guide',
    description: 'Slow and grounding. Helps you notice the present moment, your breath and how you feel.',
    icon: 'leaf-outline',
  },
];

const STYLE_VALUES = new Set<string>(COMPANION_STYLES.map((s) => s.value));
/** Older accounts used three styles; map them onto the closest of the current five. */
const LEGACY_STYLES: Record<string, CompanionStyle> = { friend: 'companion', supporter: 'motivator', guide: 'listener' };

export function normalizeStyle(value: string | null | undefined): CompanionStyle {
  if (value && STYLE_VALUES.has(value)) return value as CompanionStyle;
  return (value && LEGACY_STYLES[value]) || 'listener';
}

/** Greeting under "Hi, I'm …" on an empty chat, matched to the chosen style. */
export const COMPANION_WELCOME: Record<CompanionStyle, string> = {
  listener: "I'm here, and I'm listening. Say as much or as little as you like.",
  motivator: "Good to see you. Tell me what's on your plate, and we'll find one small step together.",
  companion: "Hey, how's your day going? I'd love to hear about it, big things or small.",
  coach: "What's on your mind today? If there's something you're working towards, we can think it through together.",
  mindfulness: "Let's slow down for a moment. Take a breath, and tell me how you're feeling right now.",
};

/** Short line under the companion's name in the chat header. */
export const STYLE_CAPTION: Record<CompanionStyle, string> = {
  listener: 'Here to listen',
  motivator: 'In your corner',
  companion: 'Always glad to hear from you',
  coach: 'Thinking it through with you',
  mindfulness: 'One breath at a time',
};

/** One-tap ways to start a conversation when you don't know what to say. */
export const CONVERSATION_STARTERS = [
  'I had a rough day',
  "I'm feeling anxious",
  'Something good happened today',
  'I just need to vent',
  "I can't switch off my thoughts",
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

/** Groups for the things the companion remembers (Phase 9). */
export const MEMORY_KINDS: { value: import('@/types').MemoryKind; label: string; emoji: string }[] = [
  { value: 'hobby', label: 'Hobbies & likes', emoji: '🎨' },
  { value: 'work', label: 'Work & studies', emoji: '💼' },
  { value: 'goal', label: 'Goals & plans', emoji: '🎯' },
  { value: 'stress', label: 'Things that stress you', emoji: '🌧️' },
  { value: 'preference', label: 'How you like to talk', emoji: '💛' },
  { value: 'other', label: 'Other', emoji: '🌱' },
];
