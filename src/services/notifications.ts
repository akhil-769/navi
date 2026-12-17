import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { NotificationPreferences } from '@/types';

/**
 * Local daily reminders (scheduled on the phone; nothing is sent from a server).
 * One gentle reminder a day covers both the mood check-in and the day's activities.
 */

export const notificationsSupported = Platform.OS === 'android' || Platform.OS === 'ios';

export type PermissionState = 'granted' | 'denied' | 'blocked' | 'undetermined' | 'unsupported';

const CHANNEL_ID = 'daily-reminders';

let handlerConfigured = false;

/** Show reminders even if they arrive while the app is open. Call once at startup. */
export function configureNotifications(): void {
  if (!notificationsSupported || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Android 13+ only shows the permission prompt after a channel exists. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Daily reminders',
    description: 'A gentle daily reminder to check in with NaVi',
    // Exported through a re-export the lint plugin can't follow; used this way in Expo's docs.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function getPermissionState(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  if (p.status === 'denied') return p.canAskAgain ? 'denied' : 'blocked';
  return 'undetermined';
}

/**
 * Asks for permission, but only when the user has just chosen to turn reminders on, and
 * never once the system says we may not ask again ("blocked"): the user is then sent to
 * the phone's settings instead of being prompted repeatedly.
 */
export async function requestPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  await ensureChannel();
  const current = await getPermissionState();
  if (current === 'granted' || current === 'blocked') return current;
  const result = await Notifications.requestPermissionsAsync();
  if (result.granted) return 'granted';
  return result.canAskAgain ? 'denied' : 'blocked';
}

export async function cancelReminders(): Promise<void> {
  if (!notificationsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

async function scheduleDailyReminder(reminderTime: string): Promise<void> {
  const [hour, minute] = reminderTime.split(':').map(Number);
  await cancelReminders(); // never leave duplicates behind
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'A moment for you',
      body: 'How are you feeling today? Check in, and see your three small activities.',
      data: { screen: 'mood' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL_ID,
    },
  });
}

/**
 * Makes the phone's schedule match the saved preferences. Safe to call often
 * (on app start, after saving settings). Never asks for permission itself.
 */
export async function syncReminderSchedule(prefs: NotificationPreferences | null): Promise<void> {
  if (!notificationsSupported) return;
  if (prefs?.enabled && (await getPermissionState()) === 'granted') {
    await scheduleDailyReminder(prefs.reminderTime);
  } else {
    await cancelReminders();
  }
}
