import { ACTIVITY_TEMPLATES, type ActivityTemplate } from '@/constants/activities';
import { hashString } from '@/lib/dates';
import type { Profession } from '@/types';

/**
 * Picks the day's activities for a user.
 *
 * It is deterministic: the same user on the same date always gets the same activities,
 * so suggestions stay stable across restarts and only change when the date changes.
 * Templates that match the user's interests get a small boost.
 */
export function pickDailyActivities(options: {
  userId: string;
  dateKey: string;
  profession: Profession;
  interests: string[];
  count: number;
}): ActivityTemplate[] {
  const { userId, dateKey, profession, interests, count } = options;

  const eligible = ACTIVITY_TEMPLATES.filter((t) => !t.for || t.for.includes(profession));

  const scored = eligible.map((t) => {
    let score = hashString(`${userId}:${dateKey}:${t.id}`) % 1000;
    if (t.interest && interests.includes(t.interest)) score += 250;
    if (t.for) score += 150; // keep at least some profession-specific suggestions in rotation
    return { t, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map((s) => s.t);
}
