import { hashString } from '@/lib/dates';
import type { GoalId, Level, MoodEntry, Profession, Profile, YesterdaySteps } from '@/types';

export const ENERGY_OPTIONS: { value: Level; label: string }[] = [
  { value: 1, label: '🪫 Low' },
  { value: 2, label: '🔋 Okay' },
  { value: 3, label: '⚡ Good' },
];
export const SLEEP_OPTIONS: { value: Level; label: string }[] = [
  { value: 1, label: '😴 Poorly' },
  { value: 2, label: '🛏️ Okay' },
  { value: 3, label: '🌙 Well' },
];
export const STRESS_OPTIONS: { value: Level; label: string }[] = [
  { value: 1, label: '🍃 Calm' },
  { value: 2, label: '🌥️ A little' },
  { value: 3, label: '🌧️ A lot' },
];
export const YESTERDAY_OPTIONS: { value: YesterdaySteps; label: string }[] = [
  { value: 'yes', label: '🌱 Yes' },
  { value: 'some', label: 'Some of it' },
  { value: 'not_yet', label: 'Not this time' },
];

/** Questions linked to what the user said feels hardest (their "challenge" answer). */
const CHALLENGE_QUESTIONS: [RegExp, string[]][] = [
  [/exam|pressure|deadline|workload/i, [
    'What is one thing on your plate today that you can make a little smaller?',
    'When the pressure builds up, what helps you breathe a bit easier?',
  ]],
  [/time|chores|long hours|free time|routine/i, [
    'Where did your time go yesterday, and is there anything you would change today?',
    'What is one thing you could let go of today to make space for yourself?',
  ]],
  [/focus|self-discipline/i, [
    'When did you feel most focused recently? What was different about it?',
    'What usually pulls your attention away, and could you set it aside for a while today?',
  ]],
  [/lonely|alone|isolation|unappreciated/i, [
    'Is there someone you would like to hear from this week?',
    'What is a small way you could feel a little more connected today?',
  ]],
  [/career|stuck|growth|aim|unsure/i, [
    'What is something you enjoyed doing recently, even a little?',
    'If things went well this month, what would feel different?',
  ]],
  [/money|income|cash/i, [
    'Money worries can be heavy. What is one thing that is within your control today?',
  ]],
  [/rejection|interview|motivated|customers|clients/i, [
    'What is one small thing you did recently that you are quietly proud of?',
    'After a setback, what helps you get going again?',
  ]],
  [/balance|boundar|manager|team|family/i, [
    'Where would you like to draw a gentle line today, for your own sake?',
    'Who or what gave you energy recently, and who or what took it?',
  ]],
  [/health|active/i, [
    'What is one gentle way you could move or rest today?',
  ]],
  [/useful|decision/i, [
    'What is something you did recently that made a difference, however small?',
  ]],
];

const GOAL_QUESTIONS: Record<GoalId, string[]> = {
  confidence: ['When did you last surprise yourself in a good way?', 'What is one thing you are better at than you give yourself credit for?'],
  stress: ['What is weighing on you most today?', 'What helps you unwind when the day gets heavy?'],
  routine: ['What is one part of your day you would like to feel steadier?', 'What small habit would make tomorrow a little easier?'],
  focus: ['What is the one thing that matters most today?', 'When do you focus best: morning, afternoon or night?'],
  communication: ['Is there a conversation you have been putting off?', 'When did you last feel truly heard by someone?'],
  positivity: ['What is one good thing, however small, from the last day?', 'What made you smile recently?'],
  sleep: ['How do your evenings usually wind down?', 'What tends to keep you up at night?'],
  overthinking: ['Is there a thought that keeps coming back today?', 'What would you tell a friend who was going round in circles about this?'],
};

const PROFESSION_QUESTIONS: Record<Profession, string[]> = {
  student: ['How are your studies feeling this week?', 'What is one thing you learned recently that you liked?'],
  working_professional: ['How is work treating you this week?', 'What is one thing at work you are looking forward to, or not?'],
  homemaker: ['Did you get any time for yourself yesterday?', 'Who looks after you while you look after everyone else?'],
  entrepreneur: ['What is taking up most of your headspace in the business right now?', 'What is one win, big or small, from this week?'],
  freelancer: ['How is the balance between work and rest this week?', 'What kind of work has felt good lately?'],
  job_seeker: ['How are you holding up with the search this week?', 'What is something about you that a good employer would be lucky to have?'],
  retired: ['What filled your day yesterday?', 'What is something you have been meaning to try?'],
  other: ['What is on your mind today?', 'What would make today feel a little better?'],
};

const GENERAL = ['What is on your mind today?', 'What would make today feel a little lighter?', 'What are you looking forward to, even a little?'];

/**
 * One gentle reflection question for today. It follows up on yesterday's check-in when there
 * was something to follow up on, and otherwise draws on what the user told us about their life
 * and goals. The same user gets the same question all day.
 */
export function dailyQuestion(profile: Profile, dateKey: string, yesterday: MoodEntry | null): string {
  const pick = (list: string[], salt: string) => list[hashString(`${profile.id}:${dateKey}:${salt}`) % list.length];

  if (yesterday) {
    if (yesterday.moodScore <= 2) return 'Yesterday felt hard. Is anything a little different today?';
    if (yesterday.stress === 3) return 'Yesterday was stressful. What helped, even a little?';
    if (yesterday.sleepQuality === 1) return 'You slept poorly the night before. How are you feeling now?';
    if (yesterday.moodScore === 5) return 'Yesterday felt great. What made it a good day?';
  }

  const pools: string[][] = [];
  const challenge = profile.occupationDetails.challenge;
  if (challenge) {
    const match = CHALLENGE_QUESTIONS.find(([re]) => re.test(challenge));
    if (match) pools.push(match[1]);
  }
  for (const g of profile.goals) pools.push(GOAL_QUESTIONS[g]);
  pools.push(PROFESSION_QUESTIONS[profile.profession] ?? GENERAL);
  pools.push(GENERAL);

  const pool = pools[hashString(`${profile.id}:${dateKey}:pool`) % pools.length];
  return pick(pool, 'q');
}
