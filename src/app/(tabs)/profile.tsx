import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppSwitch } from '@/components/AppSwitch';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { Columns } from '@/components/Columns';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingsRow } from '@/components/SettingsRow';
import { colors, spacing } from '@/constants/theme';
import { formatTime } from '@/lib/dates';
import { useSession } from '@/providers/SessionProvider';
import {
  COMPANION_STYLES,
  HUMOR_STYLES,
  SCRIPT_NOTES,
  SCRIPT_PREFS,
  SLANG_LEVELS,
  SLANG_NOTES,
} from '@/constants/content';
import { GOALS, PROFESSION_LABELS } from '@/constants/profileOptions';
import { DEFAULT_CHAT_PREFS, type ChatPrefs, type HumorStyle, type NotificationPreferences } from '@/types';

/** Profile & settings. */
export default function Profile() {
  const router = useRouter();
  const { user, profile, notificationPrefs, signOut, setHumorStyle, setChatPrefs } = useSession();
  const prefs = profile?.chatPrefs ?? DEFAULT_CHAT_PREFS;
  const [prefsError, setPrefsError] = useState<string | null>(null);
  async function onPrefs(patch: Partial<ChatPrefs>) {
    setPrefsError(null);
    try {
      await setChatPrefs(patch);
    } catch (e) {
      setPrefsError(e instanceof Error ? e.message : 'That setting was not saved.');
    }
  }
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
    <Screen gradient="calm" wide>
      <AppText variant="title">Profile</AppText>

      <Columns>
        <>
          <Card style={{ marginTop: spacing.xl }}>
            <AppText variant="heading">{profile?.name}</AppText>
            <AppText color={colors.textMuted}>
              {profile?.age} · {profile ? PROFESSION_LABELS[profile.profession] : ''}
              {professionDetail ? ` · ${professionDetail}` : ''}
            </AppText>
            {goalLabels.length > 0 && (
              <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
                Goals: {goalLabels.map((g) => g!.label).join(', ')}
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

          <SectionHeader title={`How ${profile?.companionName || 'NaVi'} talks`} />
          <Card>
            <ChoiceChips<ChatPrefs['scriptPref']>
              label="Language and script"
              options={SCRIPT_PREFS}
              value={prefs.scriptPref}
              onChange={(v) => v && v !== prefs.scriptPref && void onPrefs({ scriptPref: v })}
            />
            <AppText variant="caption" color={colors.textMuted}>
              {SCRIPT_NOTES[prefs.scriptPref]}
            </AppText>
            <View style={{ marginTop: spacing.md }}>
              <ChoiceChips<ChatPrefs['slangLevel']>
                label="Slang"
                options={SLANG_LEVELS}
                value={prefs.slangLevel}
                onChange={(v) => v && v !== prefs.slangLevel && void onPrefs({ slangLevel: v })}
              />
              <AppText variant="caption" color={colors.textMuted}>
                {SLANG_NOTES[prefs.slangLevel]}
              </AppText>
            </View>
            <ToggleRow
              label="Playful roasting"
              note="Light teasing about harmless things, only when you're in a playful mood."
              value={prefs.roasting}
              onChange={(v) => void onPrefs({ roasting: v })}
            />
            <ToggleRow
              label="Mild swearing"
              note="An occasional mild word when you talk that way. Never at you, never abuse words, never when you're upset."
              value={prefs.mildSwearing}
              onChange={(v) => void onPrefs({ mildSwearing: v })}
            />
            <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.sm }}>
              You can also just tell {profile?.companionName || 'NaVi'} in chat, like “no slang please”, and it changes
              straight away.
            </AppText>
            {prefsError && (
              <AppText variant="caption" color={colors.danger} style={{ marginTop: spacing.xs }}>
                {prefsError}
              </AppText>
            )}
          </Card>
        </>
        <>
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
            <SettingsRow
              icon="mic-outline"
              label="Voice check-ins"
              value={prefs.voiceCues ? 'On' : 'Off'}
              onPress={() => router.push('/voice-checkins')}
            />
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
            <AppText variant="caption" color={colors.textMuted} center>
              Logging out permanently deletes your chats since you last logged in. Check-ins and memories stay.
            </AppText>
            <PrimaryButton
              title="Delete account"
              variant="danger"
              icon="trash-outline"
              onPress={() => router.push('/delete-account')}
            />
          </View>
        </>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md, marginTop: spacing.xxl },
});

function reminderSummary(prefs: NotificationPreferences | null): string {
  if (!prefs) return 'Off';
  const parts = [
    prefs.morningEnabled && `Morning ${formatTime(prefs.morningTime)}`,
    prefs.enabled && `Evening ${formatTime(prefs.reminderTime)}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Off';
}

function ToggleRow({
  label,
  note,
  value,
  onChange,
}: {
  label: string;
  note: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={toggleStyles.row}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {note}
        </AppText>
      </View>
      <AppSwitch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

const toggleStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
});
