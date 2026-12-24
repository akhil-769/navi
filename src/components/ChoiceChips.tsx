import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radius, spacing } from '@/constants/theme';

type Option<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  label?: string;
  options: readonly Option<T>[];
  value: T | null;
  /** Tapping the selected chip again clears it (all of these questions are optional). */
  onChange: (value: T | null) => void;
  disabled?: boolean;
};

/** A single choice shown as chips. */
export function ChoiceChips<T extends string | number>({ label, options, value, onChange, disabled }: Props<T>) {
  return (
    <View style={styles.wrapper}>
      {label && (
        <AppText variant="label" color={colors.textMuted}>
          {label}
        </AppText>
      )}
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <Pressable
              key={String(o.value)}
              disabled={disabled}
              onPress={() => onChange(selected ? null : o.value)}
              accessibilityRole="radio"
              accessibilityLabel={label ? `${label}: ${o.label}` : o.label}
              aria-checked={selected}
              accessibilityState={{ checked: selected, disabled }}
              style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}>
              <AppText variant="label" color={selected ? colors.white : colors.forest}>
                {o.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Turns plain strings into chip options. */
export const asOptions = <T extends string>(values: readonly T[]) => values.map((v) => ({ value: v, label: v }));

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selected: { backgroundColor: colors.forest, borderColor: colors.forest },
});
