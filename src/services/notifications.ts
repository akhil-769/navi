import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { NotificationPreferences } from '@/types';

/**
 * Local daily reminders (scheduled on the phone; nothing is sent from a server).
 * Two optional, gentle nudges:
 *   🌱 morning: "Here's today's small step"  → opens Today's Growth
 *   🌙 evening: "How did today feel?"         → opens the Happy Meter check-in
 *   🌿 monthly (1st, only if a reminder is on) → opens Memory Lane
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
    description: 'Gentle morning and evening reminders from NaVi',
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

export type ReminderScreen = 'growth' | 'mood' | 'memory-lane';

async function scheduleDaily(time: string, title: string, body: string, screen: ReminderScreen): Promise<void> {
  const [hour, minute] = time.split(':').map(Number);
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { screen } },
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
  await cancelReminders(); // never leave duplicates or old times behind
  if (!prefs || (!prefs.enabled && !prefs.morningEnabled)) return;
  if ((await getPermissionState()) !== 'granted') return;
  await ensureChannel();
  if (prefs.morningEnabled) {
    await scheduleDaily(prefs.morningTime, '🌱 Good morning', "Here's today's small step.", 'growth');
  }
  if (prefs.enabled) {
    await scheduleDaily(prefs.reminderTime, '🌙 Before you rest', 'How did today feel?', 'mood');
  }
  // Once a month, with whichever reminder the user already chose: Memory Lane is ready.
  const [hour, minute] = (prefs.morningEnabled ? prefs.morningTime : prefs.reminderTime).split(':').map(Number);
  await Notifications.scheduleNotificationAsync({
    content: { title: '🌿 Memory Lane', body: 'A gentle look back on last month is ready.', data: { screen: 'memory-lane' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour, minute, channelId: CHANNEL_ID },
  });
}
