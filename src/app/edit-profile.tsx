import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { CompanionPicker } from '@/components/CompanionPicker';
import { OptionRow } from '@/components/OptionRow';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { config } from '@/constants/config';
import { INTEREST_OPTIONS } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import { validateAge, validateCompanionName, validateName } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';
import { PROFESSION_LABELS, type CompanionStyle, type Profession } from '@/types';

const PROFESSIONS = Object.keys(PROFESSION_LABELS) as Profession[];

/** Edit name, age, profession and interests. Saved to Supabase; RLS limits it to the user's own row. */
export default function EditProfile() {
  const router = useRouter();
  const { profile, saveProfile } = useSession();

  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(profile ? String(profile.age) : '');
  const [profession, setProfession] = useState<Profession>(profile?.profession ?? 'other');
  const [qualification, setQualification] = useState(profile?.qualification ?? '');
  const [designation, setDesignation] = useState(profile?.designation ?? '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [companionName, setCompanionName] = useState(profile?.companionName ?? 'NaVi');
  const [companionStyle, setCompanionStyle] = useState<CompanionStyle>(profile?.companionStyle ?? 'companion');
  const [errors, setErrors] = useState<{ name?: string | null; age?: string | null; companionName?: string | null }>(
    {},
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!profile) return null; // the route guard only allows onboarded users here

  async function save() {
    const next = { name: validateName(name), age: validateAge(age), companionName: validateCompanionName(companionName) };
    setErrors(next);
    if (next.name || next.age || next.companionName || !profile) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveProfile({
        name: name.trim(),
        age: Number(age),
        profession,
        qualification: profession === 'student' ? qualification.trim() || null : null,
        designation: profession === 'working_professional' ? designation.trim() || null : null,
        interests,
        consentAt: profile.consentAt,
        onboardingCompleted: true,
        companionName: companionName.trim(),
        companionStyle,
      });
      router.back(); // only after the server confirmed the save
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Your changes were not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen keyboard edges={['bottom']}>
      <View style={styles.section}>
        <TextField
          label="Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setErrors((e) => ({ ...e, name: null }));
          }}
          autoComplete="given-name"
          error={errors.name}
        />
        <TextField
          label="Age"
          value={age}
          onChangeText={(t) => {
            setAge(t.replace(/[^0-9]/g, ''));
            setErrors((e) => ({ ...e, age: null }));
          }}
          keyboardType="number-pad"
          maxLength={3}
          error={errors.age}
          helper={`NaVi is for adults aged ${config.minimumAge} and over.`}
        />
      </View>

      <AppText variant="heading" style={styles.heading}>
        Your companion
      </AppText>
      <CompanionPicker
        name={companionName}
        onNameChange={(n) => {
          setCompanionName(n);
          setErrors((e) => ({ ...e, companionName: null }));
        }}
        nameError={errors.companionName}
        style={companionStyle}
        onStyleChange={setCompanionStyle}
      />

      <AppText variant="heading" style={styles.heading}>
        What you do
      </AppText>
      <View style={styles.section}>
        {PROFESSIONS.map((p) => (
          <OptionRow key={p} label={PROFESSION_LABELS[p]} selected={profession === p} onPress={() => setProfession(p)} />
        ))}
        {profession === 'student' && (
          <TextField label="Qualification (optional)" value={qualification} onChangeText={setQualification} />
        )}
        {profession === 'working_professional' && (
          <TextField label="Designation (optional)" value={designation} onChangeText={setDesignation} />
        )}
      </View>

      <AppText variant="heading" style={styles.heading}>
        Interests
      </AppText>
      <AppText variant="caption" color={colors.textMuted} style={{ marginBottom: spacing.md }}>
        Changes to profession or interests shape tomorrow&apos;s activities; today&apos;s stay the same.
      </AppText>
      <View style={styles.chips}>
        {INTEREST_OPTIONS.map((i) => (
          <Chip
            key={i}
            label={i}
            selected={interests.includes(i)}
            onPress={() => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))}
          />
        ))}
      </View>

      <View style={styles.footer}>
        {saveError && <ErrorState message={saveError} />}
        <PrimaryButton title="Save changes" onPress={save} loading={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  heading: { marginTop: spacing.xl, marginBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { gap: spacing.md, marginTop: spacing.xxl },
});
