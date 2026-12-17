import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radius, spacing } from '@/constants/theme';

/** Three gently pulsing dots in a reply bubble, shown until the first words of a reply arrive. */
export function TypingBubble({ name }: { name: string }) {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce) return;
        const pulse = (v: Animated.Value) =>
          Animated.sequence([
            Animated.timing(v, { toValue: 1, duration: 350, useNativeDriver: true }),
            Animated.timing(v, { toValue: 0.3, duration: 350, useNativeDriver: true }),
          ]);
        loop = Animated.loop(Animated.stagger(180, dots.map(pulse)));
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [dots]);

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <View style={styles.bubble} accessibilityLabel={`${name} is thinking`}>
        {dots.map((v, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: v }]} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textMuted}>
        {name} is thinking…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs },
  bubble: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.sage },
});
