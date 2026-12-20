import type { Gender, GoalId, Profession } from '@/types';

/**
 * The optional "a little more about you" questions for each occupation.
 * Every question is optional, and answers are only used to personalise NaVi
 * (the companion's understanding of your day and your daily steps).
 * Text answers are short (max 100 characters). The database limits the whole set to 4 KB.
 */
export interface OccupationQuestion {
  key: string;
  label: string;
  /** Free text, or one of a few choices. */
  kind: 'text' | 'choice';
  options?: string[];
  placeholder?: string;
  /** Shown as "(optional, private)" for answers some people may not want to share. */
  sensitive?: boolean;
}

export const DETAIL_MAX_LENGTH = 100;
export const PREFER_NOT_TO_SAY = 'Prefer not to say';

const YEARS_OF_EXPERIENCE = ['Less than 1', '1–3', '3–5', '5–10', '10+'];
const TEAM_SIZE = ['Just me', '2–10', '11–50', '50+'];

export const OCCUPATION_QUESTIONS: Record<Profession, OccupationQuestion[]> = {
  student: [
    { key: 'institution', label: 'College or school', kind: 'text', placeholder: 'e.g. Delhi University' },
    { key: 'degree', label: 'Degree or course', kind: 'text', placeholder: 'e.g. B.Tech' },
    { key: 'year', label: 'Year', kind: 'choice', options: ['1st year', '2nd year', '3rd year', '4th year', '5th year+', 'Postgraduate'] },
    { key: 'major', label: 'Major or subject', kind: 'text', placeholder: 'e.g. Computer Science' },
    { key: 'living', label: 'Where you stay', kind: 'choice', options: ['Hostel', 'Day scholar', 'PG / rented', 'With family'] },
    { key: 'cgpa', label: 'CGPA or grades', kind: 'text', placeholder: 'e.g. 8.2', sensitive: true },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Exams and pressure', 'Managing time', 'Staying focused', 'Feeling lonely', 'Unsure about my career', 'Money worries', 'Something else'] },
    { key: 'goal', label: 'A goal for this term', kind: 'text', placeholder: 'e.g. Study a little every day' },
    { key: 'dream_career', label: 'Dream career', kind: 'text', placeholder: 'e.g. Product designer' },
  ],
  working_professional: [
    { key: 'company', label: 'Company', kind: 'text', placeholder: 'e.g. Infosys', sensitive: true },
    { key: 'industry', label: 'Industry', kind: 'choice', options: ['Technology', 'Finance', 'Healthcare', 'Education', 'Sales & marketing', 'Manufacturing', 'Government', 'Creative', 'Other'] },
    { key: 'title', label: 'Job title', kind: 'text', placeholder: 'e.g. Designer' },
    { key: 'years', label: 'Years of experience', kind: 'choice', options: YEARS_OF_EXPERIENCE },
    { key: 'work_mode', label: 'Where you work', kind: 'choice', options: ['Office', 'Remote', 'Hybrid'] },
    { key: 'hours', label: 'Usual working hours a day', kind: 'choice', options: ['Under 8', '8–10', 'More than 10'] },
    { key: 'team_size', label: 'Team size', kind: 'choice', options: TEAM_SIZE },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Workload', 'Deadlines', 'Work-life balance', 'Manager or team', 'Career growth', 'Feeling stuck', 'Something else'] },
    { key: 'goal', label: 'A goal you are working towards', kind: 'text', placeholder: 'e.g. Leave work on time' },
  ],
  homemaker: [
    { key: 'qualification', label: 'Highest qualification', kind: 'text', placeholder: 'e.g. B.Com' },
    { key: 'marital_status', label: 'Marital status', kind: 'choice', options: ['Single', 'Married', 'Separated', 'Divorced', 'Widowed', PREFER_NOT_TO_SAY], sensitive: true },
    { key: 'living_with', label: 'Who you live with', kind: 'choice', options: ['Partner', 'Children', 'Parents or in-laws', 'Joint family', 'Alone', PREFER_NOT_TO_SAY], sensitive: true },
    { key: 'previous_occupation', label: 'Previous occupation', kind: 'text', placeholder: 'e.g. Teacher' },
    { key: 'hobbies', label: 'Hobbies', kind: 'text', placeholder: 'e.g. Gardening, music' },
    { key: 'challenge', label: 'What is hardest in a usual day?', kind: 'choice', options: ['Never-ending chores', 'No time for myself', 'Feeling unappreciated', 'Feeling lonely', 'Family responsibilities', 'Something else'] },
    { key: 'goal', label: 'A personal goal', kind: 'text', placeholder: 'e.g. Read again' },
  ],
  entrepreneur: [
    { key: 'business', label: 'What your business does', kind: 'text', placeholder: 'e.g. Bakery, software, clothing' },
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['Just an idea', 'Just started', 'Growing', 'Established'] },
    { key: 'team_size', label: 'Team size', kind: 'choice', options: TEAM_SIZE },
    { key: 'years', label: 'Years running it', kind: 'choice', options: YEARS_OF_EXPERIENCE },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Money and cash flow', 'Uncertainty', 'Long hours', 'Hiring or team', 'Finding customers', 'Too many decisions', 'Something else'] },
    { key: 'goal', label: 'A goal you are working towards', kind: 'text', placeholder: 'e.g. First 100 customers' },
  ],
  freelancer: [
    { key: 'field', label: 'Your field', kind: 'text', placeholder: 'e.g. Writing, design, video' },
    { key: 'years', label: 'Years freelancing', kind: 'choice', options: YEARS_OF_EXPERIENCE },
    { key: 'clients', label: 'Work at the moment', kind: 'choice', options: ['Steady', 'Up and down', 'Looking for clients'] },
    { key: 'work_hours', label: 'Your working hours', kind: 'choice', options: ['Regular', 'All over the place', 'Mostly at night'] },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Irregular income', 'Finding clients', 'Working alone', 'Boundaries with clients', 'Self-discipline', 'Something else'] },
    { key: 'goal', label: 'A goal you are working towards', kind: 'text', placeholder: 'e.g. Two regular clients' },
  ],
  job_seeker: [
    { key: 'field', label: 'Field you are looking in', kind: 'text', placeholder: 'e.g. Data analysis' },
    { key: 'searching_for', label: 'How long you have been looking', kind: 'choice', options: ['Under a month', '1–3 months', '3–6 months', 'More than 6 months'] },
    { key: 'last_role', label: 'Last role', kind: 'text', placeholder: 'e.g. Sales executive' },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Rejections', 'Interview nerves', 'Staying motivated', 'Money worries', 'Family pressure', 'Unsure what to aim for', 'Something else'] },
    { key: 'goal', label: 'A goal for the next few weeks', kind: 'text', placeholder: 'e.g. Apply to 3 jobs a week' },
  ],
  retired: [
    { key: 'previous_occupation', label: 'What you did before', kind: 'text', placeholder: 'e.g. Bank manager' },
    { key: 'years_retired', label: 'Retired for', kind: 'choice', options: ['Under a year', '1–5 years', '5–10 years', 'More than 10 years'] },
    { key: 'living_with', label: 'Who you live with', kind: 'choice', options: ['Partner', 'Children', 'Joint family', 'Alone', PREFER_NOT_TO_SAY], sensitive: true },
    { key: 'hobbies', label: 'Hobbies', kind: 'text', placeholder: 'e.g. Walking, gardening' },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'choice', options: ['Too much free time', 'Feeling lonely', 'Staying active', 'Feeling less useful', 'Worries about health', 'Something else'] },
    { key: 'goal', label: 'A personal goal', kind: 'text', placeholder: 'e.g. Learn something new' },
  ],
  other: [
    { key: 'describe', label: 'What fills most of your days?', kind: 'text', placeholder: 'e.g. Caring for a parent, artist, volunteer' },
    { key: 'routine', label: 'How your days usually look', kind: 'choice', options: ['Busy', 'Steady', 'Quiet', 'Different every day'] },
    { key: 'challenge', label: 'What feels hardest right now?', kind: 'text', placeholder: 'In a few words' },
    { key: 'goal', label: 'A goal you are working towards', kind: 'text', placeholder: 'In a few words' },
  ],
};

export const PROFESSION_LABELS: Record<Profession, string> = {
  student: 'Student',
  working_professional: 'Working Professional',
  homemaker: 'Homemaker',
  entrepreneur: 'Entrepreneur',
  freelancer: 'Freelancer',
  job_seeker: 'Job Seeker',
  retired: 'Retired',
  other: 'Other',
};

export const PROFESSIONS = Object.keys(PROFESSION_LABELS) as Profession[];

/** Keeps only answers to the chosen occupation's questions, trimmed and within limits. */
export function cleanOccupationDetails(profession: Profession, details: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const q of OCCUPATION_QUESTIONS[profession]) {
    const v = (details[q.key] ?? '').replace(/\s+/g, ' ').trim().slice(0, DETAIL_MAX_LENGTH);
    if (!v) continue;
    if (q.kind === 'choice' && !q.options?.includes(v)) continue;
    out[q.key] = v;
  }
  return out;
}

export const GOALS: { id: GoalId; label: string; emoji: string }[] = [
  { id: 'confidence', label: 'Build confidence', emoji: '💪' },
  { id: 'stress', label: 'Reduce stress', emoji: '🍃' },
  { id: 'routine', label: 'Better routine', emoji: '🗓️' },
  { id: 'focus', label: 'Improve focus', emoji: '🎯' },
  { id: 'communication', label: 'Improve communication', emoji: '💬' },
  { id: 'positivity', label: 'Become more positive', emoji: '🌤️' },
  { id: 'sleep', label: 'Sleep better', emoji: '🌙' },
  { id: 'overthinking', label: 'Reduce overthinking', emoji: '🧠' },
];

export const GENDERS: { value: Gender; label: string }[] = [
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_say', label: PREFER_NOT_TO_SAY },
];

/** Languages the companion can reply in. It always follows the language you actually write in. */
export const LANGUAGES = [
  'English',
  'Hindi',
  'Hinglish',
  'Bengali',
  'Gujarati',
  'Kannada',
  'Malayalam',
  'Marathi',
  'Punjabi',
  'Tamil',
  'Telugu',
  'Urdu',
] as const;
