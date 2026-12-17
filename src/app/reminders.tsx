import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Disclaimer } from '@/components/Disclaimer';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { TimePicker } from '@/components/TimePicker';
import { colors, radius, spacing } from '@/constants/theme';
import { formatTime } from '@/lib/dates';
import { useSession } from '@/providers/SessionProvider';
import {
  getPermissionState,
  requestPermission,
  syncReminderSchedule,
  type PermissionState,
} from '@/services/notifications';

/** Turn the daily reminder on/off and choose its time. */
export default function Reminders() {
  const { notificationPrefs, saveNotificationPrefs } = useSession();
  const [enabled, setEnabled] = useState(notificationPrefs?.enabled ?? false);
  const [time, setTime] = useState(notificationPrefs?.reminderTime ?? '20:00');
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    getPermissionState()
      .then(setPermission)
      .catch(() => setPermission('undetermined'));
  }, []);

  const unchanged = enabled === (notificationPrefs?.enabled ?? false) && time === (notificationPrefs?.reminderTime ?? '20:00');

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      let state: PermissionState = 'granted';
      if (enabled) {
        // Only ask when the user is turning reminders on; never once the phone says "don't ask again".
        state = await requestPermission();
        setPermission(state);
      }
      if (enabled && state !== 'granted') {
        setError(
          state === 'unsupported'
            ? 'Reminders only work in the phone app.'
            : 'NaVi needs permission to send notifications. Reminders were not turned on.',
        );
        return;
      }
      const prefs = { enabled, reminderTime: time };
      await saveNotificationPrefs(prefs); // saved on the server first…
      await syncReminderSchedule(prefs); // …then scheduled (or cancelled) on this phone
      setSaved(enabled ? `Saved. You'll get a gentle reminder at ${formatTime(time)} each day.` : 'Saved. Daily reminders are off.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your reminder settings were not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen edges={['bottom']}>
      <AppText color={colors.textMuted}>
        One gentle notification a day to check in with your mood and see your small activities.
      </AppText>

      <Card style={{ marginTop: spacing.xl }}>
        <View style={styles.switchRow}>
          <AppText variant="bodyStrong" style={{ flex: 1 }}>
            Daily reminder
          </AppText>
          <Switch
            value={enabled}
            onValueChange={(v) => {
              setEnabled(v);
              setSaved(null);
            }}
            trackColor={{ true: colors.sage, false: colors.border }}
            thumbColor={colors.white}
            accessibilityLabel="Daily reminder"
          />
        </View>
        {enabled && (
          <View style={{ marginTop: spacing.xl }}>
            <TimePicker
              value={time}
              onChange={(t) => {
                setTime(t);
                setSaved(null);
              }}
              disabled={saving}
            />
          </View>
        )}
      </Card>

      {permission === 'blocked' && (
        <Card tone="cream" style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <AppText>
            Notifications for NaVi are turned off in your phone&apos;s settings. To get reminders, allow
            notifications there.
          </AppText>
          <PrimaryButton title="Open phone settings" variant="secondary" compact onPress={() => Linking.openSettings()} />
        </Card>
      )}
      {permission === 'unsupported' && (
        <View style={{ marginTop: spacing.lg }}>
          <Disclaimer text="Reminders are scheduled on your phone, so they only work in the Android/iOS app." />
        </View>
      )}

      <View style={styles.footer}>
        {error && <ErrorState message={error} />}
        {saved && (
          <View style={styles.saved} accessibilityRole="alert">
            <Icon name="checkmark-circle" size={20} color={colors.success} />
            <AppText style={{ flex: 1 }}>{saved}</AppText>
          </View>
        )}
        <PrimaryButton title="Save" onPress={save} loading={saving} disabled={unchanged && !error} />
        <AppText variant="caption" color={colors.textFaint} center>
          Reminders are scheduled on this phone and may arrive a few minutes late to save battery.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footer: { gap: spacing.md, marginTop: spacing.xxl },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.sageSoft,
  },
});
