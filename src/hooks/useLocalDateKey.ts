import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toLocalDateKey } from '@/lib/dates';

/**
 * Today's local date as YYYY-MM-DD. Updates at midnight and whenever the app returns
 * to the foreground, so daily content refreshes without restarting the app.
 */
export function useLocalDateKey(): string {
  const [dateKey, setDateKey] = useState(() => toLocalDateKey());

  useEffect(() => {
    const update = () => setDateKey(toLocalDateKey());

    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const timer = setTimeout(update, nextMidnight.getTime() - now.getTime());

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [dateKey]);

  return dateKey;
}
