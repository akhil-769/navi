import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useSession } from '@/providers/SessionProvider';
import { configureNotifications, notificationsSupported, syncReminderSchedule } from '@/services/notifications';

/**
 * Keeps this phone's scheduled reminder in line with the saved settings (e.g. after
 * reinstalling, logging in on a new phone, or changing settings elsewhere), and opens
 * the Mood tab when the user taps a reminder.
 */
export function useReminderSync() {
  const { notificationPrefs } = useSession();
  const router = useRouter();

  const enabled = notificationPrefs?.enabled ?? false;
  const time = notificationPrefs?.reminderTime ?? null;
  useEffect(() => {
    if (!notificationsSupported) return;
    configureNotifications();
    syncReminderSchedule(time ? { enabled, reminderTime: time } : null).catch(() => undefined);
  }, [enabled, time]);

  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (response?.notification.request.content.data?.screen !== 'mood') return;
      Notifications.clearLastNotificationResponse(); // handled once, so it doesn't reopen Mood later
      router.navigate('/mood');
    };
    // App opened by tapping a reminder while it was closed…
    open(Notifications.getLastNotificationResponse());
    // …or while it was running.
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);
}
