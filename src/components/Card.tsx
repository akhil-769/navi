import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  tone?: 'surface' | 'sky' | 'apricot' | 'paper';
  accessibilityLabel?: string;
};

const toneColors = {
  surface: colors.surface,
  sky: colors.skySoft,
  apricot: colors.apricotLight,
  paper: colors.paperDeep,
};

export function Card({ children, style, onPress, tone = 'surface', accessibilityLabel }: Props) {
  const base = [styles.card, { backgroundColor: toneColors[tone] }, tone === 'surface' && shadows.card, style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [base, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
