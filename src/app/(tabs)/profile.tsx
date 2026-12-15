import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Disclaimer } from '@/components/Disclaimer';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingsRow } from '@/components/SettingsRow';
import { colors, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';
import { PROFESSION_LABELS } from '@/types';

/**
 * Profile & settings.
 * Phase 1: layout, logout. Phase 5 adds editing, reminder controls and real account deletion.
 */
export default function Profile() {
  const router = useRouter();
  const { user, profile, notificationPrefs, signOut } = useSession();
  const [notice, setNotice] = useState<string | null>(null);

  function confirmDelete() {
    const message =
      'This will permanently delete your account, conversations, mood entries and activities. This cannot be undone.';
    const onConfirm = () => setNotice('Account deletion is connected in a later milestone. Nothing was deleted.');
    if (Platform.OS === 'web') {
      // Alert with buttons is not supported on web; use the browser dialog for previews.
      if (globalThis.confirm?.(message)) onConfirm();
      return;
    }
    Alert.alert('Delete account?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onConfirm },
    ]);
  }

  const professionDetail =
    profile?.profession === 'student'
      ? profile.qualification
      : profile?.profession === 'working_professional'
        ? profile.designation
        : null;

  return (
    <Screen gradient="calm">
      <AppText variant="title">Profile</AppText>

      <Card style={{ marginTop: spacing.xl }}>
        <AppText variant="heading">{profile?.name}</AppText>
        <AppText color={colors.textMuted}>
          {profile?.age} · {profile ? PROFESSION_LABELS[profile.profession] : ''}
          {professionDetail ? ` · ${professionDetail}` : ''}
        </AppText>
        {profile && profile.interests.length > 0 && (
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
            Interests: {profile.interests.join(', ')}
          </AppText>
        )}
        <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.sm }}>
          {user?.email}
        </AppText>
      </Card>

      <SectionHeader title="Settings" />
      <Card>
        <SettingsRow
          icon="create-outline"
          label="Edit profile"
          onPress={() => setNotice('Profile editing is connected in a later milestone.')}
        />
        <SettingsRow
          icon="notifications-outline"
          label="Daily reminder"
          value={notificationPrefs?.enabled ? `On · ${notificationPrefs.reminderTime}` : 'Off'}
          onPress={() => setNotice('Reminder settings are connected in a later milestone.')}
        />
      </Card>

      <SectionHeader title="Support & information" />
      <Card>
        <SettingsRow icon="medkit-outline" label="Get help now" onPress={() => router.push('/crisis-support')} />
        <SettingsRow icon="shield-checkmark-outline" label="Privacy" onPress={() => router.push('/privacy')} />
        <SettingsRow icon="information-circle-outline" label="About NaVi" onPress={() => router.push('/about')} />
      </Card>

      {notice && (
        <View style={{ marginTop: spacing.lg }}>
          <Disclaimer text={notice} />
        </View>
      )}

      <View style={styles.actions}>
        <PrimaryButton title="Log out" variant="secondary" icon="log-out-outline" onPress={signOut} />
        <PrimaryButton title="Delete account" variant="danger" icon="trash-outline" onPress={confirmDelete} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md, marginTop: spacing.xxl },
});
