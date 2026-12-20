import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { asOptions, ChoiceChips } from '@/components/ChoiceChips';
import { OptionRow } from '@/components/OptionRow';
import { TextField } from '@/components/TextField';
import { config } from '@/constants/config';
import { INTEREST_OPTIONS } from '@/constants/content';
import {
  DETAIL_MAX_LENGTH,
  GENDERS,
  GOALS,
  LANGUAGES,
  OCCUPATION_QUESTIONS,
  PROFESSION_LABELS,
  PROFESSIONS,
} from '@/constants/profileOptions';
import { colors, spacing } from '@/constants/theme';
import type { DraftErrors, ProfileDraft } from '@/lib/profileDraft';

type SectionProps = {
  draft: ProfileDraft;
  update: (patch: Partial<ProfileDraft>) => void;
  errors?: DraftErrors;
};

/** Name, age and the optional basics. */
export function AboutYouFields({ draft, update, errors = {} }: SectionProps) {
  return (
    <View style={styles.section}>
      <TextField
        label="What should NaVi call you?"
        value={draft.name}
        onChangeText={(name) => update({ name })}
        placeholder="Your first name or a nickname"
        autoComplete="given-name"
        error={errors.name}
      />
      <TextField
        label="Your age"
        value={draft.age}
        onChangeText={(t) => update({ age: t.replace(/[^0-9]/g, '') })}
        keyboardType="number-pad"
        maxLength={3}
        placeholder="e.g. 24"
        error={errors.age}
        helper={`NaVi is for adults aged ${config.minimumAge} and over.`}
      />
      <AppText variant="caption" color={colors.textMuted} style={styles.optionalNote}>
        Everything below is optional. Share only what you are comfortable with.
      </AppText>
      <TextField
        label="Full name (optional)"
        value={draft.fullName}
        onChangeText={(fullName) => update({ fullName })}
        autoComplete="name"
        maxLength={80}
        error={errors.fullName}
      />
      <ChoiceChips
        label="Gender (optional)"
        options={GENDERS}
        value={draft.gender}
        onChange={(gender) => update({ gender })}
      />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <TextField
            label="City (optional)"
            value={draft.city}
            onChangeText={(city) => update({ city })}
            maxLength={60}
            error={errors.city}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            label="Country (optional)"
            value={draft.country}
            onChangeText={(country) => update({ country })}
            maxLength={60}
            placeholder="e.g. India"
            error={errors.country}
          />
        </View>
      </View>
      <ChoiceChips
        label="Language you'd like to talk in"
        options={asOptions(LANGUAGES)}
        value={draft.preferredLanguage as (typeof LANGUAGES)[number]}
        onChange={(v) => update({ preferredLanguage: v ?? 'English' })}
      />
    </View>
  );
}

/** The eight occupations. Changing it clears answers that belonged to the old one. */
export function ProfessionPicker({ draft, update, errors = {} }: SectionProps) {
  return (
    <View style={styles.section}>
      {PROFESSIONS.map((p) => (
        <OptionRow
          key={p}
          label={PROFESSION_LABELS[p]}
          selected={draft.profession === p}
          onPress={() => p !== draft.profession && update({ profession: p, occupationDetails: {} })}
        />
      ))}
      {errors.profession && (
        <AppText variant="caption" color={colors.danger}>
          {errors.profession}
        </AppText>
      )}
    </View>
  );
}

/** The optional follow-up questions for the chosen occupation. */
export function OccupationFields({ draft, update }: SectionProps) {
  if (!draft.profession) return null;
  const details = draft.occupationDetails;
  const set = (key: string, value: string | null) => {
    const next = { ...details };
    if (value) next[key] = value;
    else delete next[key];
    update({ occupationDetails: next });
  };
  return (
    <View style={styles.section}>
      {OCCUPATION_QUESTIONS[draft.profession].map((q) => {
        const label = `${q.label} (optional${q.sensitive ? ', private' : ''})`;
        return q.kind === 'choice' ? (
          <ChoiceChips
            key={q.key}
            label={label}
            options={asOptions(q.options ?? [])}
            value={details[q.key] ?? null}
            onChange={(v) => set(q.key, v)}
          />
        ) : (
          <TextField
            key={q.key}
            label={label}
            value={details[q.key] ?? ''}
            onChangeText={(t) => set(q.key, t)}
            placeholder={q.placeholder}
            maxLength={DETAIL_MAX_LENGTH}
          />
        );
      })}
    </View>
  );
}

/** Personal goals (any number, all optional). */
export function GoalPicker({ draft, update }: SectionProps) {
  return (
    <View style={styles.chips}>
      {GOALS.map((g) => (
        <Chip
          key={g.id}
          label={`${g.emoji} ${g.label}`}
          selected={draft.goals.includes(g.id)}
          onPress={() =>
            update({
              goals: draft.goals.includes(g.id) ? draft.goals.filter((x) => x !== g.id) : [...draft.goals, g.id],
            })
          }
        />
      ))}
    </View>
  );
}

export function InterestPicker({ draft, update }: SectionProps) {
  return (
    <View style={styles.chips}>
      {INTEREST_OPTIONS.map((i) => (
        <Chip
          key={i}
          label={i}
          selected={draft.interests.includes(i)}
          onPress={() =>
            update({
              interests: draft.interests.includes(i) ? draft.interests.filter((x) => x !== i) : [...draft.interests, i],
            })
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  optionalNote: { marginTop: spacing.sm },
});
