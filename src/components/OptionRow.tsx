import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/constants/theme';

/** A single-choice row with a radio indicator, an optional icon and an optional description. */
export function OptionRow({
  label,
  description,
  icon,
  selected,
  onPress,
}: {
  label: string;
  description?: string;
  icon?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      accessibilityHint={description}
      style={[styles.option, selected && styles.optionSelected]}>
      {icon && <Icon name={icon} size={22} color={selected ? colors.forest : colors.textMuted} />}
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={selected ? colors.forest : colors.text}>
          {label}
        </AppText>
        {description && (
          <AppText variant="caption" color={colors.textMuted}>
            {description}
          </AppText>
        )}
      </View>
      <View style={[styles.radio, selected && styles.radioOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  optionSelected: { borderColor: colors.forest, backgroundColor: colors.sageSoft },
  text: { flex: 1, gap: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.control },
  radioOn: { borderColor: colors.forest, borderWidth: 6 },
});
