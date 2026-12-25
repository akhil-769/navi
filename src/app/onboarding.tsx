import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { CompanionPicker } from '@/components/CompanionPicker';
import { Disclaimer } from '@/components/Disclaimer';
import { Icon } from '@/components/Icon';
import {
  AboutYouFields,
  GoalPicker,
  InterestPicker,
  OccupationFields,
  ProfessionPicker,
} from '@/components/profile/ProfileSections';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { config } from '@/constants/config';
import { DISCLAIMER } from '@/constants/content';
import { PROFESSION_LABELS } from '@/constants/profileOptions';
import { colors, spacing } from '@/constants/theme';
import {
  draftFromProfile,
  draftToProfile,
  hasErrors,
  validateAbout,
  type DraftErrors,
  type ProfileDraft,
} from '@/lib/profileDraft';
import { validateCompanionName } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';
import { requestPermission } from '@/services/notifications';

const STEPS = ['About you', 'Your companion', 'What you do', 'A little more', 'Your goals', 'Privacy'] as const;

export default function Onboarding() {
  const { saveProfile, saveNotificationPrefs } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(null));
  const update = (patch: Partial<ProfileDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors({});
  };
  const [morningOn, setMorningOn] = useState(false);
  const [eveningOn, setEveningOn] = useState(false);
  const [consent, setConsent] = useState(false);

  const [errors, setErrors] = useState<DraftErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function next() {
    let e: DraftErrors = {};
    if (step === 0) e = validateAbout(draft);
    if (step === 1) e = { companionName: validateCompanionName(draft.companionName) };
    if (step === 2 && !draft.profession) e = { profession: 'Please choose the option that fits best.' };
    setErrors(e);
    if (hasErrors(e)) return;
    setStep((s) => s + 1);
  }

  async function finish() {
    if (!consent || !draft.profession) return;
    setSaving(true);
    setSaveError(null);
    try {
      // Ask for notification permission only because the user just chose a reminder.
      // If they decline, reminders stay off (they can turn them on later in Profile).
      const allowed = morningOn || eveningOn ? (await requestPermission()) === 'granted' : false;
      // Reminder settings first: saving the profile switches straight into the main app.
      await saveNotificationPrefs({
        enabled: allowed && eveningOn,
        reminderTime: '21:00',
        morningEnabled: allowed && morningOn,
        morningTime: '08:00',
      });
      await saveProfile(draftToProfile(draft, { consentAt: new Date().toISOString(), onboardingCompleted: true, memoryEnabled: true }));
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'We could not save your details. Please try again.');
      setSaving(false);
    }
  }

  return (
    <Screen keyboard gradient="calm" edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
        <Logo size={44} />
      </View>
      <View style={styles.progressRow}>
        {STEPS.map((s, i) => (
          <View key={s} style={[styles.progress, i <= step && styles.progressActive]} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textMuted}>
        Step {step + 1} of {STEPS.length}
      </AppText>
      <AppText variant="title" style={{ marginBottom: spacing.lg }}>
        {STEPS[step]}
      </AppText>

      {step === 0 && <AboutYouFields draft={draft} update={update} errors={errors} />}

      {step === 1 && (
        <CompanionPicker
          name={draft.companionName}
          onNameChange={(companionName) => update({ companionName })}
          nameError={errors.companionName}
          style={draft.companionStyle}
          onStyleChange={(companionStyle) => update({ companionStyle })}
        />
      )}

      {step === 2 && <ProfessionPicker draft={draft} update={update} errors={errors} />}

      {step === 3 && draft.profession && (
        <View style={styles.section}>
          <AppText color={colors.textMuted}>
            A few questions about life as a {PROFESSION_LABELS[draft.profession].toLowerCase()}. They help{' '}
            {draft.companionName.trim() || 'NaVi'} understand your days. All of them are optional, so skip
            anything you like.
          </AppText>
          <OccupationFields draft={draft} update={update} />
        </View>
      )}

      {step === 4 && (
        <View style={styles.section}>
          <AppText color={colors.textMuted}>
            What would you like to work on? Pick any that feel right. Your daily steps will lean towards them.
          </AppText>
          <GoalPicker draft={draft} update={update} />
          <AppText variant="label" color={colors.textMuted} style={{ marginTop: spacing.lg }}>
            Interests (optional)
          </AppText>
          <InterestPicker draft={draft} update={update} />
        </View>
      )}

      {step === 5 && (
        <View style={styles.section}>
          <AppText variant="label" color={colors.textMuted}>
            Gentle reminders (optional)
          </AppText>
          <View style={styles.chips}>
            <Chip label="Morning step · 8:00 AM" selected={morningOn} onPress={() => setMorningOn((v) => !v)} />
            <Chip label="Evening check-in · 9:00 PM" selected={eveningOn} onPress={() => setEveningOn((v) => !v)} />
          </View>
          <AppText variant="caption" color={colors.textFaint}>
            You can change the times later in Profile › Reminders.
          </AppText>
          <Card>
            <AppText style={{ marginBottom: spacing.sm }}>
              To personalise NaVi, we store what you told us about yourself, your goals, mood check-ins
              and conversations in your private account.
            </AppText>
            <AppText color={colors.textMuted}>
              Only you can access your data. We do not use advertising trackers. You can delete your
              account and all your data at any time from Profile.
            </AppText>
            <PrimaryButton
              title="Read the full privacy notice"
              variant="ghost"
              compact
              onPress={() => router.push('/privacy')}
              style={{ alignSelf: 'flex-start', paddingHorizontal: 0, marginTop: spacing.sm }}
            />
          </Card>
          <Disclaimer text={DISCLAIMER} />
          <Pressable
            onPress={() => setConsent((c) => !c)}
            style={styles.consentRow}
            accessibilityRole="checkbox"
            aria-checked={consent}
            accessibilityState={{ checked: consent }}>
            <View style={[styles.checkbox, consent && styles.checkboxOn]}>
              {consent && <Icon name="checkmark" size={16} color={colors.white} />}
            </View>
            <AppText style={{ flex: 1 }}>
              I am {config.minimumAge} or older and I agree to NaVi storing this information to
              personalise my experience.
            </AppText>
          </Pressable>
          {saveError && <ErrorState message={saveError} />}
        </View>
      )}

      <View style={styles.footer}>
        {step > 0 && (
          <PrimaryButton
            title="Back"
            variant="secondary"
            onPress={() => setStep((s) => s - 1)}
            style={{ flex: 1 }}
          />
        )}
        {step < STEPS.length - 1 ? (
          <PrimaryButton title={step === 3 && Object.keys(draft.occupationDetails).length === 0 ? 'Skip for now' : 'Continue'} onPress={next} style={{ flex: 2 }} />
        ) : (
          <PrimaryButton
            title="Start using NaVi"
            onPress={finish}
            disabled={!consent}
            loading={saving}
            style={{ flex: 2 }}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  progress: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressActive: { backgroundColor: colors.royal },
  section: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: 'auto', paddingTop: spacing.xl },
  consentRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.sm },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.royal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: { backgroundColor: colors.royal },
});
