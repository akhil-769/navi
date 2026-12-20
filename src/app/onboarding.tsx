import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { CompanionPicker } from '@/components/CompanionPicker';
import { Disclaimer } from '@/components/Disclaimer';
import { Icon } from '@/components/Icon';
import { OptionRow } from '@/components/OptionRow';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { config } from '@/constants/config';
import { DEFAULT_COMPANION_NAME, DISCLAIMER, INTEREST_OPTIONS } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import { validateAge, validateCompanionName, validateName } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';
import { requestPermission } from '@/services/notifications';
import { PROFESSION_LABELS, type CompanionStyle, type Profession } from '@/types';

const STEPS = ['About you', 'Your companion', 'What you do', 'Your preferences', 'Privacy'] as const;
const PROFESSIONS = Object.keys(PROFESSION_LABELS) as Profession[];

export default function Onboarding() {
  const { saveProfile, saveNotificationPrefs } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [companionName, setCompanionName] = useState(DEFAULT_COMPANION_NAME);
  const [companionStyle, setCompanionStyle] = useState<CompanionStyle>('listener');
  const [profession, setProfession] = useState<Profession | null>(null);
  const [qualification, setQualification] = useState('');
  const [designation, setDesignation] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [morningOn, setMorningOn] = useState(false);
  const [eveningOn, setEveningOn] = useState(false);
  const [consent, setConsent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function next() {
    if (step === 0) {
      const e = { name: validateName(name), age: validateAge(age) };
      setErrors(e);
      if (e.name || e.age) return;
    }
    if (step === 1) {
      const e = { companionName: validateCompanionName(companionName) };
      setErrors(e);
      if (e.companionName) return;
    }
    if (step === 2 && !profession) {
      setErrors({ profession: 'Please choose the option that fits best.' });
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
  }

  async function finish() {
    if (!consent || !profession) return;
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
      await saveProfile({
        name: name.trim(),
        age: Number(age),
        profession,
        qualification: profession === 'student' ? qualification.trim() || null : null,
        designation: profession === 'working_professional' ? designation.trim() || null : null,
        interests,
        consentAt: new Date().toISOString(),
        onboardingCompleted: true,
        companionName: companionName.trim(),
        companionStyle,
      });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'We could not save your details. Please try again.');
      setSaving(false);
    }
  }

  return (
    <Screen keyboard gradient="calm" edges={['top', 'bottom']}>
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

      {step === 0 && (
        <View style={styles.section}>
          <TextField
            label="What should NaVi call you?"
            value={name}
            onChangeText={setName}
            placeholder="Your first name"
            autoComplete="given-name"
            error={errors.name}
          />
          <TextField
            label="Your age"
            value={age}
            onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={3}
            placeholder="e.g. 24"
            error={errors.age}
            helper={`NaVi is for adults aged ${config.minimumAge} and over.`}
          />
        </View>
      )}

      {step === 1 && (
        <CompanionPicker
          name={companionName}
          onNameChange={(n) => {
            setCompanionName(n);
            setErrors({});
          }}
          nameError={errors.companionName}
          style={companionStyle}
          onStyleChange={setCompanionStyle}
        />
      )}

      {step === 2 && (
        <View style={styles.section}>
          {PROFESSIONS.map((p) => (
            <OptionRow
              key={p}
              label={PROFESSION_LABELS[p]}
              selected={profession === p}
              onPress={() => setProfession(p)}
            />
          ))}
          {errors.profession && (
            <AppText variant="caption" color={colors.danger}>
              {errors.profession}
            </AppText>
          )}
          {profession === 'student' && (
            <TextField
              label="Qualification (optional)"
              value={qualification}
              onChangeText={setQualification}
              placeholder="e.g. B.Sc, 2nd year"
            />
          )}
          {profession === 'working_professional' && (
            <TextField
              label="Designation (optional)"
              value={designation}
              onChangeText={setDesignation}
              placeholder="e.g. Designer"
            />
          )}
        </View>
      )}

      {step === 3 && (
        <View style={styles.section}>
          <AppText variant="label" color={colors.textMuted}>
            Interests (optional). These help tailor your daily activities.
          </AppText>
          <View style={styles.chips}>
            {INTEREST_OPTIONS.map((i) => (
              <Chip
                key={i}
                label={i}
                selected={interests.includes(i)}
                onPress={() =>
                  setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))
                }
              />
            ))}
          </View>
          <AppText variant="label" color={colors.textMuted} style={{ marginTop: spacing.lg }}>
            Gentle reminders (optional)
          </AppText>
          <View style={styles.chips}>
            <Chip label="🌱 Morning step · 8:00 AM" selected={morningOn} onPress={() => setMorningOn((v) => !v)} />
            <Chip label="🌙 Evening check-in · 9:00 PM" selected={eveningOn} onPress={() => setEveningOn((v) => !v)} />
          </View>
          <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.xs }}>
            You can change the times later in Profile › Reminders.
          </AppText>
        </View>
      )}

      {step === 4 && (
        <View style={styles.section}>
          <Card>
            <AppText style={{ marginBottom: spacing.sm }}>
              To personalise NaVi, we store your name, age, profession, interests, mood check-ins and
              conversations in your private account.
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
          <PrimaryButton title="Continue" onPress={next} style={{ flex: 2 }} />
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
  progressActive: { backgroundColor: colors.sage },
  section: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: 'auto', paddingTop: spacing.xl },
  consentRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.sm },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: { backgroundColor: colors.sage },
});
