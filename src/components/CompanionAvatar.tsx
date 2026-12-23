import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * A soft lavender-to-peach circle with the first letter of the companion's chosen name.
 * With `breathing`, it swells and settles very slowly, like calm breathing.
 */
export function CompanionAvatar({ name, size = 40, breathing = false }: { name: string; size?: number; breathing?: boolean }) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? 'N';
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!breathing || reduced !== false) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.06, duration: 2600, easing: ease, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 2600, easing: ease, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathing, reduced, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }} accessible={false}>
      <LinearGradient
        colors={[colors.sage, colors.blue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
        <AppText style={{ color: colors.white, fontSize: size * 0.44, lineHeight: size * 0.56, fontWeight: '700' }}>
          {initial}
        </AppText>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
