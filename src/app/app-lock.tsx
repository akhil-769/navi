import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Disclaimer } from '@/components/Disclaimer';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { colors, spacing } from '@/constants/theme';
import { useAppLock } from '@/providers/AppLockProvider';

/** Privacy lock settings: fingerprint / phone PIN lock and screenshot blocking. */
export default function AppLockSettings() {
  const { supported, settings, authenticate, update, deviceHasLock } = useAppLock();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function toggleLock(on: boolean) {
    setError(null);
    setBusy(true);
    try {
      if (on) {
        if (!(await deviceHasLock())) {
          setError('Set up a screen lock (PIN, pattern or fingerprint) in your phone settings first.');
          return;
        }
        // Prove it works before turning it on, so nobody gets locked out.
        if (!(await authenticate('Confirm to turn on the lock'))) {
          setError('The lock was not turned on because confirmation did not succeed.');
          return;
        }
      } else if (!(await authenticate('Confirm to turn off the lock'))) {
        return; // only the phone's owner can turn it off
      }
      await update({ ...settings, enabled: on });
    } finally {
      setBusy(false);
    }
  }

  if (!supported) {
    return (
      <Screen edges={['bottom']}>
        <Disclaimer text="The privacy lock uses your phone's fingerprint or PIN, so it is only available in the Android/iOS app." />
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <AppText color={colors.textMuted}>
        Your conversations are personal. These settings keep them private if someone else picks up your phone.
      </AppText>
      <Card style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        <Row
          title="Lock NaVi"
          detail="Ask for your fingerprint or phone PIN when NaVi opens, and after it has been in the background."
          value={settings.enabled}
          disabled={busy}
          onChange={toggleLock}
        />
        <View style={styles.divider} />
        <Row
          title="Hide content"
          detail="Block screenshots and show a blank preview in your recent apps."
          value={settings.hideContent}
          disabled={busy}
          onChange={(v) => void update({ ...settings, hideContent: v })}
        />
      </Card>
      {error && (
        <View style={{ marginTop: spacing.lg }}>
          <ErrorState message={error} />
        </View>
      )}
      <View style={{ marginTop: spacing.lg }}>
        <Disclaimer text="These settings are saved on this phone only. If you forget your phone PIN, log out and log back in." />
      </View>
    </Screen>
  );
}

function Row(props: { title: string; detail: string; value: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">{props.title}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {props.detail}
        </AppText>
      </View>
      <Switch
        value={props.value}
        disabled={props.disabled}
        onValueChange={props.onChange}
        trackColor={{ true: colors.sage, false: colors.border }}
        thumbColor={colors.white}
        accessibilityLabel={props.title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
