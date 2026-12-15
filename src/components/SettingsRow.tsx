import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { colors, MIN_TOUCH, spacing } from '@/constants/theme';

type Props = {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  destructive?: boolean;
};

export function SettingsRow({ icon, label, value, onPress, right, destructive }: Props) {
  const tint = destructive ? colors.danger : colors.forest;
  const content = (
    <>
      <Icon name={icon} size={20} color={tint} />
      <View style={styles.text}>
        <AppText color={tint}>{label}</AppText>
        {value ? (
          <AppText variant="caption" color={colors.textMuted}>
            {value}
          </AppText>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-forward" size={18} color={colors.textFaint} /> : null)}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TOUCH + 8,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1 },
});
