import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingsRow } from '@/components/SettingsRow';
import { colors, spacing } from '@/constants/theme';
import { formatTime } from '@/lib/dates';
import { useSession } from '@/providers/SessionProvider';
import { COMPANION_STYLES, HUMOR_STYLES } from '@/constants/content';
import { GOALS, PROFESSION_LABELS } from '@/constants/profileOptions';
import type { HumorStyle, NotificationPreferences } from '@/types';

/** Profile & settings. */
export default function Profile() {
  const router = useRouter();
  const { user, profile, notificationPrefs, signOut, setHumorStyle } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [humorError, setHumorError] = useState<string | null>(null);

  async function onHumor(style: HumorStyle | null) {
    if (!style || style === profile?.humorStyle) return;
    setHumorError(null);
    try {
      await setHumorStyle(style);
    } catch (e) {
      setHumorError(e instanceof Error ? e.message : 'That setting was not saved.');
    }
  }

  const details = profile?.occupationDetails ?? {};
  const professionDetail = details.title ?? details.degree ?? details.business ?? details.field ?? null;
  const goalLabels = (profile?.goals ?? []).map((g) => GOALS.find((x) => x.id === g)).filter(Boolean);

  async function onSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Screen gradient="calm">
      <AppText variant="title">Profile</AppText>

      <Card style={{ marginTop: spacing.xl }}>
        <AppText variant="heading">{profile?.name}</AppText>
        <AppText color={colors.textMuted}>
          {profile?.age} · {profile ? PROFESSION_LABELS[profile.profession] : ''}
          {professionDetail ? ` · ${professionDetail}` : ''}
        </AppText>
        {goalLabels.length > 0 && (
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
            Goals: {goalLabels.map((g) => `${g!.emoji} ${g!.label}`).join(', ')}
          </AppText>
        )}
        {profile && profile.interests.length > 0 && (
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
            Interests: {profile.interests.join(', ')}
          </AppText>
        )}
        <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.sm }}>
          Signed in as {user?.email}
        </AppText>
      </Card>

      <SectionHeader title={`How ${profile?.companionName || 'NaVi'} jokes`} />
      <Card>
        <ChoiceChips<HumorStyle>
          options={HUMOR_STYLES}
          value={profile?.humorStyle ?? 'witty'}
          onChange={(v) => void onHumor(v)}
        />
        <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
          {HUMOR_STYLES.find((h) => h.value === (profile?.humorStyle ?? 'witty'))?.note}
        </AppText>
        {humorError && (
          <AppText variant="caption" color={colors.danger} style={{ marginTop: spacing.xs }}>
            {humorError}
          </AppText>
        )}
      </Card>

      <SectionHeader title="Settings" />
      <Card>
        <SettingsRow icon="create-outline" label="Edit profile" onPress={() => router.push('/edit-profile')} />
        <SettingsRow
          icon="chatbubble-ellipses-outline"
          label="Your companion"
          value={
            profile
              ? `${profile.companionName} · ${COMPANION_STYLES.find((s) => s.value === profile.companionStyle)?.label ?? ''}`
              : undefined
          }
          onPress={() => router.push('/edit-profile')}
        />
        <SettingsRow
          icon="notifications-outline"
          label="Reminders"
          value={reminderSummary(notificationPrefs)}
          onPress={() => router.push('/reminders')}
        />
        <SettingsRow
          icon="leaf-outline"
          label={`What ${profile?.companionName || 'NaVi'} remembers`}
          value={profile?.memoryEnabled ? 'On' : 'Off'}
          onPress={() => router.push('/memories')}
        />
        <SettingsRow icon="images-outline" label="Memory Lane" onPress={() => router.push('/memory-lane')} />
        <SettingsRow icon="lock-closed-outline" label="Privacy lock" onPress={() => router.push('/app-lock')} />
      </Card>

      <SectionHeader title="Support & information" />
      <Card>
        <SettingsRow icon="medkit-outline" label="Get help now" onPress={() => router.push('/crisis-support')} />
        <SettingsRow icon="shield-checkmark-outline" label="Privacy" onPress={() => router.push('/privacy')} />
        <SettingsRow icon="information-circle-outline" label="About NaVi" onPress={() => router.push('/about')} />
      </Card>

      <View style={styles.actions}>
        <PrimaryButton
          title="Log out"
          variant="secondary"
          icon="log-out-outline"
          onPress={onSignOut}
          loading={signingOut}
        />
        <PrimaryButton
          title="Delete account"
          variant="danger"
          icon="trash-outline"
          onPress={() => router.push('/delete-account')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md, marginTop: spacing.xxl },
});

function reminderSummary(prefs: NotificationPreferences | null): string {
  if (!prefs) return 'Off';
  const parts = [
    prefs.morningEnabled && `🌱 ${formatTime(prefs.morningTime)}`,
    prefs.enabled && `🌙 ${formatTime(prefs.reminderTime)}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Off';
}
