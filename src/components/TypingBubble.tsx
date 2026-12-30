import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { CHAT_AVATAR } from '@/components/ChatBubble';
import { CompanionAvatar } from '@/components/CompanionAvatar';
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
      <CompanionAvatar name={name} size={CHAT_AVATAR} />
      <View style={styles.bubble} accessible accessibilityLabel={`${name} is writing`}>
        {dots.map((v, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: v }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginVertical: spacing.sm - 2 },
  bubble: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    borderBottomLeftRadius: spacing.xs + 2,
    backgroundColor: colors.white,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.sky },
});
