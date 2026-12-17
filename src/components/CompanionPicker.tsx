import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Disclaimer } from '@/components/Disclaimer';
import { OptionRow } from '@/components/OptionRow';
import { TextField } from '@/components/TextField';
import { COMPANION_STYLE_NOTE, COMPANION_STYLES } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import type { CompanionStyle } from '@/types';

/** Lets the user name their AI companion and choose how it talks. Used in onboarding and Edit profile. */
export function CompanionPicker({
  name,
  onNameChange,
  nameError,
  style,
  onStyleChange,
}: {
  name: string;
  onNameChange: (name: string) => void;
  nameError?: string | null;
  style: CompanionStyle;
  onStyleChange: (style: CompanionStyle) => void;
}) {
  return (
    <View style={styles.section}>
      <TextField
        label="Your companion's name"
        value={name}
        onChangeText={onNameChange}
        placeholder="e.g. NaVi, Maya, Arjun"
        maxLength={30}
        autoCapitalize="words"
        error={nameError}
        helper="Call your companion anything you like."
      />
      <AppText variant="label" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
        How should {name.trim() || 'your companion'} talk with you?
      </AppText>
      <View style={styles.options} accessibilityRole="radiogroup">
        {COMPANION_STYLES.map((s) => (
          <OptionRow
            key={s.value}
            label={s.label}
            description={s.description}
            icon={s.icon}
            selected={style === s.value}
            onPress={() => onStyleChange(s.value)}
          />
        ))}
      </View>
      <Disclaimer text={COMPANION_STYLE_NOTE} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  options: { gap: spacing.sm },
});
