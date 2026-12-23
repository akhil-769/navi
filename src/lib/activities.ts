import { ACTIVITY_TEMPLATES, type ActivityTemplate } from '@/constants/activities';
import { ageStage } from '@/lib/ageStage';
import { hashString } from '@/lib/dates';
import type { GoalId, Profession } from '@/types';

/**
 * Picks the day's activities for a user.
 *
 * It is deterministic: the same user on the same date always gets the same activities,
 * so suggestions stay stable across restarts and only change when the date changes.
 * Templates that match the user's goals, occupation and interests get a boost.
 */
export function pickDailyActivities(options: {
  userId: string;
  dateKey: string;
  profession: Profession;
  interests: string[];
  goals?: GoalId[];
  /** Their age; only the broad life stage is used. */
  age?: number | null;
  count: number;
}): ActivityTemplate[] {
  const { userId, dateKey, profession, interests, goals = [], count } = options;
  const stage = ageStage(options.age);

  const eligible = ACTIVITY_TEMPLATES.filter(
    (t) => (!t.for || t.for.includes(profession)) && (!t.ages || (stage !== null && t.ages.includes(stage))),
  );

  const scored = eligible.map((t) => {
    let score = hashString(`${userId}:${dateKey}:${t.id}`) % 1000;
    if (t.interest && interests.includes(t.interest)) score += 400;
    if (t.for) score += 600; // their occupation's own steps lead
    if (t.ages) score += 500; // and steps for their stage of life
    if (t.goals?.some((g) => goals.includes(g))) score += 800; // then steps for their goals; chance only orders similar ones
    return { t, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map((s) => s.t);
}
