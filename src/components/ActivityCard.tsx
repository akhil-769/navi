import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { colors, MIN_TOUCH, radius, shadows, spacing } from '@/constants/theme';

type Props = {
  text: string;
  icon: string;
  completed: boolean;
  onToggle: () => void;
  disabled?: boolean;
};

export function ActivityCard({ text, icon, completed, onToggle, disabled }: Props) {
  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      accessibilityRole="checkbox"
      aria-checked={completed}
      accessibilityState={{ checked: completed, disabled }}
      accessibilityLabel={text}
      style={({ pressed }) => [styles.card, completed && styles.done, pressed && { opacity: 0.85 }]}>
      <View style={[styles.iconWrap, completed && { backgroundColor: colors.royal }]}>
        <Icon name={icon} size={20} color={completed ? colors.white : colors.ink} />
      </View>
      <AppText
        style={styles.text}
        color={completed ? colors.textMuted : colors.text}>
        {text}
      </AppText>
      <View style={[styles.check, completed && styles.checkDone]}>
        {completed && <Icon name="checkmark" size={16} color={colors.white} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    minHeight: MIN_TOUCH + 16,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadows.card,
  },
  done: { backgroundColor: colors.skySoft, shadowOpacity: 0, elevation: 0 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.royal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.royal },
});
