import { ageStage, type AgeStage } from '@/lib/ageStage';
import type { CompanionStyle, MoodScore, Profession } from '@/types';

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
    description: 'Your fun, chatty friend: jokes, banter and real talk, like someone who knows you and is always glad to hear from you.',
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
  {
    value: 'partner',
    label: 'Caring Partner',
    description: 'Warm and attentive, always in your corner. Remembers the little things and checks in on you. Caring, never romantic.',
    icon: 'heart-outline',
  },
];

const STYLE_VALUES = new Set<string>(COMPANION_STYLES.map((s) => s.value));
/** Older accounts used three styles; map them onto the closest of the current ones. */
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
  partner: "There you are! I was hoping you'd drop by. How are you, really? Tell me everything.",
};

/** Short line under the companion's name in the chat header. */
export const STYLE_CAPTION: Record<CompanionStyle, string> = {
  listener: 'Here to listen',
  motivator: 'In your corner',
  companion: 'Always glad to hear from you',
  coach: 'Thinking it through with you',
  mindfulness: 'One breath at a time',
  partner: 'Always in your corner',
};

/** One-tap ways to start a conversation when you don't know what to say. */
export const CONVERSATION_STARTERS = [
  'I had a rough day',
  "I'm bored, entertain me 😄",
  'Something good happened today',
  'Ask me something fun',
  'I just need to vent',
  "I can't switch off my thoughts",
];

/**
 * A couple of extra starters that fit the person's life (Phase 13), shown before the general ones.
 * Based only on the occupation and broad age stage they chose to share.
 */
const STARTERS_BY_WORK: Partial<Record<Profession, string>> = {
  student: 'Exams are stressing me out',
  working_professional: 'Work has been a lot lately',
  homemaker: 'I never get time for myself',
  entrepreneur: 'Business worries are on my mind',
  freelancer: 'Work has been uncertain',
  job_seeker: 'The job hunt is getting to me',
  retired: 'Let me tell you about the old days',
};
const STARTERS_BY_AGE: Record<AgeStage, string> = {
  young: "I don't know what to do with my life 😅",
  adult: 'Help me find some balance',
  midlife: "I'm looking after everyone but me",
  senior: 'I feel a bit lonely today',
};

/** How the companion talks (Phase 14): shown in Profile. */
export const SCRIPT_PREFS = [
  { value: 'auto', label: 'Follow me' },
  { value: 'telugu', label: 'తెలుగు' },
  { value: 'tenglish', label: 'Tenglish' },
  { value: 'english', label: 'English' },
] as const;
export const SCRIPT_NOTES: Record<(typeof SCRIPT_PREFS)[number]['value'], string> = {
  auto: 'Replies in whatever you write: Telugu script, Tenglish or English.',
  telugu: 'Replies in Telugu script (technical words may stay in English).',
  tenglish: 'Telugu in English letters, mixed naturally: "Sare, chuddam!"',
  english: 'Clear, friendly English.',
};
export const SLANG_LEVELS = [
  { value: 'none', label: 'No slang' },
  { value: 'light', label: 'A little' },
  { value: 'full', label: 'Full Hyderabadi' },
] as const;
export const SLANG_NOTES: Record<(typeof SLANG_LEVELS)[number]['value'], string> = {
  none: 'Plain, natural language. No "bro", no slang.',
  light: 'The odd "Arey", "Abba!" or "Parledu" when it fits.',
  full: 'Relaxed Telangana banter: kirrak, lite teesko, scene ledu… still never forced.',
};

export function startersFor(profession?: Profession | null, age?: number | null): string[] {
  const stage = ageStage(age);
  const extra = [profession ? STARTERS_BY_WORK[profession] : undefined, stage ? STARTERS_BY_AGE[stage] : undefined];
  return [...new Set([...extra.filter((s): s is string => !!s), ...CONVERSATION_STARTERS])].slice(0, 6);
}

/**
 * One-tap ways to keep a conversation going: games, light talk and calming moments.
 * Each sends an ordinary message, so it is saved like any other and the companion
 * plays along (the server prompt explains how to run each game kindly and briefly).
 */
export const CHAT_ACTIVITIES: { emoji: string; label: string; message: string }[] = [
  { emoji: '😄', label: 'Tell me a joke', message: 'Tell me a clean, silly joke to cheer me up 😄' },
  { emoji: '🎲', label: 'Would you rather', message: "Let's play Would You Rather! Give me one, I'll answer, then I'll ask you one back." },
  { emoji: '🤔', label: '20 questions', message: "Let's play 20 Questions! You think of something (an animal, food or object) and I'll guess with yes/no questions." },
  { emoji: '🕵️', label: 'Spot the fake fact', message: "Let's play Spot the Fake Fact: give me three fun facts, one of them made up, and I'll guess which." },
  { emoji: '📖', label: 'Story together', message: "Let's make up a short story together, a sentence or two each. You start!" },
  { emoji: '🧠', label: 'Quick quiz', message: 'Give me a quick, easy, fun quiz: three questions on a light topic, one at a time.' },
  { emoji: '💬', label: 'Random question', message: 'Ask me a random, fun question to get us talking.' },
  { emoji: '📸', label: 'A happy memory', message: "Ask me about a happy memory from my past and let's talk about it." },
  { emoji: '🌈', label: '3 good things', message: 'Help me notice three good things from today, one at a time.' },
  { emoji: '🍿', label: 'Recommend something', message: 'Recommend a movie, song or book for my mood. Ask me a question or two first.' },
  { emoji: '🌬️', label: '1-minute calm', message: 'Guide me through a one-minute breathing exercise, one step at a time.' },
];

/** How the companion jokes. Even "dark" never touches death, suicide, illness, trauma or identity. */
export const HUMOR_STYLES = [
  { value: 'gentle', label: '🙂 Gentle', note: 'Soft, wholesome fun.' },
  { value: 'witty', label: '😄 Witty', note: 'Clever, playful jokes and puns.' },
  { value: 'dark', label: '😏 Dark & sarcastic', note: 'Dry, sarcastic humour about everyday life. Never about death, illness or trauma, and it softens when you are low.' },
] as const;

/** Shown when the server can't write today's joke (offline, or the AI isn't set up). */
export const FALLBACK_JOKES = [
  'Why did the phone go to therapy? It had too many unresolved notifications. 📱',
  'My bed and I have a special bond. Every morning it says "five more minutes", and I am a good listener.',
  'I told my chai I needed space. It said, "Fine, but you\'ll come back." It was right. ☕',
  'Why do Mondays hate exams? Because both are a little too testing.',
  'Your to-do list called. It says it misses you, but honestly, take your time.',
  'I tried to catch some fog this morning. I mist. 🌫️',
  'Plot twist: you\'re the main character, and this is just the slow-motion walking scene. 🎬',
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
  { value: 'joke', label: 'Inside joke', emoji: '😂' },
  { value: 'other', label: 'Other', emoji: '🌱' },
];
