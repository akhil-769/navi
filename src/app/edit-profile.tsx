import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { CompanionPicker } from '@/components/CompanionPicker';
import {
  AboutYouFields,
  GoalPicker,
  InterestPicker,
  OccupationFields,
  ProfessionPicker,
} from '@/components/profile/ProfileSections';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { colors, spacing } from '@/constants/theme';
import {
  draftFromProfile,
  draftToProfile,
  hasErrors,
  validateDraft,
  type DraftErrors,
  type ProfileDraft,
} from '@/lib/profileDraft';
import { useSession } from '@/providers/SessionProvider';

/** Edit everything from onboarding. Saved to Supabase; RLS limits it to the user's own row. */
export default function EditProfile() {
  const router = useRouter();
  const { profile, saveProfile } = useSession();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(profile));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!profile) return null; // the route guard only allows onboarded users here

  const update = (patch: Partial<ProfileDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch)) delete next[k as keyof DraftErrors];
      return next;
    });
  };

  async function save() {
    const e = validateDraft(draft);
    setErrors(e);
    if (hasErrors(e) || !profile) {
      setSaveError('Please check the highlighted fields.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await saveProfile(draftToProfile(draft, { consentAt: profile.consentAt, onboardingCompleted: true, memoryEnabled: profile.memoryEnabled, humorStyle: profile.humorStyle, chatPrefs: profile.chatPrefs }));
      router.back(); // only after the server confirmed the save
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Your changes were not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen keyboard edges={['bottom']}>
      <AboutYouFields draft={draft} update={update} errors={errors} />

      <AppText variant="heading" style={styles.heading}>
        Your companion
      </AppText>
      <CompanionPicker
        name={draft.companionName}
        onNameChange={(companionName) => update({ companionName })}
        nameError={errors.companionName}
        style={draft.companionStyle}
        onStyleChange={(companionStyle) => update({ companionStyle })}
      />

      <AppText variant="heading" style={styles.heading}>
        What you do
      </AppText>
      <ProfessionPicker draft={draft} update={update} errors={errors} />
      <View style={{ marginTop: spacing.lg }}>
        <OccupationFields draft={draft} update={update} />
      </View>

      <AppText variant="heading" style={styles.heading}>
        Your goals
      </AppText>
      <GoalPicker draft={draft} update={update} />

      <AppText variant="heading" style={styles.heading}>
        Interests
      </AppText>
      <InterestPicker draft={draft} update={update} />
      <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.md }}>
        Changes to your occupation, goals or interests shape tomorrow&apos;s steps; today&apos;s stay the same.
      </AppText>

      <View style={styles.footer}>
        {saveError && <ErrorState message={saveError} />}
        <PrimaryButton title="Save changes" onPress={save} loading={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: spacing.xl, marginBottom: spacing.md },
  footer: { gap: spacing.md, marginTop: spacing.xxl },
});
