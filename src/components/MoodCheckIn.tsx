import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { colors, radius, spacing } from '@/constants/theme';
import type { CheckInChoice } from '@/hooks/useVoiceCheckIn';
import type { Suggestion, SuggestionLanguage } from '@/lib/voiceCues';
import type { CheckInMood } from '@/services/checkins';

export const CHECKIN_OPTIONS: { value: CheckInMood; label: string; emoji: string }[] = [
  { value: 'good', label: 'Good', emoji: '😊' },
  { value: 'okay', label: 'Okay', emoji: '🙂' },
  { value: 'low', label: 'Low', emoji: '😔' },
  { value: 'stressed', label: 'Stressed', emoji: '😣' },
  { value: 'tired', label: 'Tired', emoji: '😴' },
  { value: 'unsaid', label: 'Prefer not to say', emoji: '🤐' },
];

const TEXT: Record<SuggestionLanguage, { yes: string; no: string; title: string; own: string; save: string; confirm: string; skip: string }> = {
  english: {
    yes: 'Check in',
    no: 'Not now',
    title: 'How are you feeling?',
    own: 'Or say it your own way (optional)',
    save: 'Save to my check-in history',
    confirm: 'Confirm',
    skip: 'Skip',
  },
  tenglish: {
    yes: 'Check in cheddam',
    no: 'Ippudu vaddu',
    title: 'Ela feel avtunnav?',
    own: 'Leda nee maatallo cheppu (optional)',
    save: 'Naa check-in history lo save chey',
    confirm: 'Confirm',
    skip: 'Skip',
  },
  telugu: {
    yes: 'చెక్-ఇన్ చేద్దాం',
    no: 'ఇప్పుడు వద్దు',
    title: 'ఎలా ఫీల్ అవుతున్నావ్?',
    own: 'లేదా నీ మాటల్లో చెప్పు (ఐచ్ఛికం)',
    save: 'నా చెక్-ఇన్ హిస్టరీలో సేవ్ చేయి',
    confirm: 'కన్ఫర్మ్',
    skip: 'స్కిప్',
  },
};

/** The gentle question NaVi asks when it notices something might be different. */
export function CheckInSuggestion({
  suggestion,
  language,
  onAccept,
  onDecline,
}: {
  suggestion: Suggestion;
  language: SuggestionLanguage;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const t = TEXT[language];
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <AppText>
        {suggestion.text} {suggestion.question}
      </AppText>
      <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        {suggestion.noPressure}
      </AppText>
      <View style={styles.buttons}>
        <PrimaryButton title={t.yes} onPress={onAccept} style={styles.button} />
        <PrimaryButton title={t.no} variant="ghost" onPress={onDecline} style={styles.button} />
      </View>
    </View>
  );
}

/** The person chooses (and can change) their mood, then confirms or skips. Nothing is pre-selected. */
export function CheckInSheet({
  language,
  initial,
  onConfirm,
  onSkip,
}: {
  language: SuggestionLanguage;
  initial?: CheckInMood | null;
  onConfirm: (choice: CheckInChoice) => void;
  onSkip: () => void;
}) {
  const t = TEXT[language];
  const [mood, setMood] = useState<CheckInMood | null>(initial ?? null);
  const [note, setNote] = useState('');
  const [save, setSave] = useState(false);
  return (
    <View style={styles.card}>
      <AppText variant="bodyStrong">{t.title}</AppText>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={t.title}>
        {CHECKIN_OPTIONS.map((o) => {
          const selected = mood === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => setMood(selected ? null : o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              accessibilityLabel={o.label}
              style={[styles.option, selected && styles.optionOn]}>
              <AppText variant="label" color={selected ? colors.white : colors.forest}>
                {o.emoji} {o.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <TextField label={t.own} value={note} onChangeText={setNote} maxLength={120} />
      <View style={styles.saveRow}>
        <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
          {t.save}
        </AppText>
        <Switch
          value={save}
          onValueChange={setSave}
          trackColor={{ true: colors.sage, false: colors.border }}
          thumbColor={colors.white}
          accessibilityLabel={t.save}
        />
      </View>
      <View style={styles.buttons}>
        <PrimaryButton
          title={t.confirm}
          onPress={() => mood && onConfirm({ mood, note, save })}
          disabled={!mood}
          style={styles.button}
        />
        <PrimaryButton title={t.skip} variant="ghost" onPress={onSkip} style={styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  button: { flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md },
  option: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.sage,
    backgroundColor: colors.white,
  },
  optionOn: { backgroundColor: colors.forest, borderColor: colors.forest },
  saveRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
});
