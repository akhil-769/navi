import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useSession } from '@/providers/SessionProvider';
import { configureNotifications, notificationsSupported, syncReminderSchedule } from '@/services/notifications';

/**
 * Keeps this phone's scheduled reminder in line with the saved settings (e.g. after
 * reinstalling, logging in on a new phone, or changing settings elsewhere), and opens
 * Today's Growth (morning) or the Mood check-in (evening) when the user taps a reminder.
 */
export function useReminderSync() {
  const { notificationPrefs } = useSession();
  const router = useRouter();

  const enabled = notificationPrefs?.enabled ?? false;
  const time = notificationPrefs?.reminderTime ?? null;
  const morningEnabled = notificationPrefs?.morningEnabled ?? false;
  const morningTime = notificationPrefs?.morningTime ?? '08:00';
  useEffect(() => {
    if (!notificationsSupported) return;
    configureNotifications();
    syncReminderSchedule(time ? { enabled, reminderTime: time, morningEnabled, morningTime } : null).catch(
      () => undefined,
    );
  }, [enabled, time, morningEnabled, morningTime]);

  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const screen = response?.notification.request.content.data?.screen;
      const target = screen === 'growth' ? '/activities' : screen === 'mood' ? '/mood' : screen === 'memory-lane' ? '/memory-lane' : null;
      if (!target) return;
      Notifications.clearLastNotificationResponse(); // handled once, so it doesn't reopen later
      if (target === '/memory-lane') router.push(target);
      else router.navigate(target);
    };
    // App opened by tapping a reminder while it was closed…
    open(Notifications.getLastNotificationResponse());
    // …or while it was running.
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);
}
