import { useMemo } from 'react';

import { config } from '@/constants/config';
import { pickDailyActivities } from '@/lib/activities';
import { toLocalDateKey } from '@/lib/dates';
import { useSession } from '@/providers/SessionProvider';

/**
 * Today's suggested activity templates for the signed-in user.
 * Phase 3 adds saving, completion tracking and offline caching on top of this.
 */
export function useTodayActivities() {
  const { user, profile } = useSession();
  const dateKey = toLocalDateKey();

  return useMemo(() => {
    if (!user || !profile) return [];
    return pickDailyActivities({
      userId: user.id,
      dateKey,
      profession: profile.profession,
      interests: profile.interests,
      count: config.dailyActivityCount,
    });
  }, [user, profile, dateKey]);
}
