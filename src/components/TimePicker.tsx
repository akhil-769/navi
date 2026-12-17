import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { formatTime } from '@/lib/dates';

type Props = {
  /** "HH:MM", 24-hour */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Simple hour / minute stepper (15-minute steps). No extra native dependency needed. */
export function TimePicker({ value, onChange, disabled }: Props) {
  const [h, m] = value.split(':').map(Number);
  const set = (hour: number, minute: number) => onChange(`${pad((hour + 24) % 24)}:${pad((minute + 60) % 60)}`);

  return (
    <View style={styles.wrap}>
      <AppText variant="title" center accessibilityLiveRegion="polite">
        {formatTime(value)}
      </AppText>
      <View style={styles.row}>
        <Stepper label="Hour" onMinus={() => set(h - 1, m)} onPlus={() => set(h + 1, m)} disabled={disabled} />
        <Stepper
          label="Minutes"
          onMinus={() => (m - 15 < 0 ? set(h - 1, 45) : set(h, m - 15))}
          onPlus={() => (m + 15 >= 60 ? set(h + 1, 0) : set(h, m - (m % 15) + 15))}
          disabled={disabled}
        />
      </View>
    </View>
  );
}

function Stepper({
  label,
  onMinus,
  onPlus,
  disabled,
}: {
  label: string;
  onMinus: () => void;
  onPlus: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <StepButton icon="remove" label={`Earlier ${label.toLowerCase()}`} onPress={onMinus} disabled={disabled} />
      <AppText variant="label" color={colors.textMuted}>
        {label}
      </AppText>
      <StepButton icon="add" label={`Later ${label.toLowerCase()}`} onPress={onPlus} disabled={disabled} />
    </View>
  );
}

function StepButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }]}>
      <Icon name={icon} size={20} color={colors.forest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.sageSoft,
    borderRadius: radius.pill,
    padding: spacing.xs,
  },
  button: {
    width: MIN_TOUCH - 4,
    height: MIN_TOUCH - 4,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
