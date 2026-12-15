import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, MIN_TOUCH, radius, spacing, typography } from '@/constants/theme';

type Props = TextInputProps & {
  label?: string;
  error?: string | null;
  helper?: string;
};

export function TextField({ label, error, helper, style, multiline, ...rest }: Props) {
  return (
    <View style={styles.wrapper}>
      {label && (
        <AppText variant="label" color={colors.textMuted}>
          {label}
        </AppText>
      )}
      <TextInput
        placeholderTextColor={colors.textFaint}
        multiline={multiline}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.multiline,
          error ? styles.inputError : null,
          style,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color={colors.textFaint}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  input: {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: MIN_TOUCH + 4,
  },
  multiline: { minHeight: 110, paddingTop: spacing.md, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
});
