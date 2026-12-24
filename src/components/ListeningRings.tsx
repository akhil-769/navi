import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * NaVi's one signature shape: rings spreading out from whoever is listening, like a voice being heard.
 * The rings swell slowly, one after another, and stay still when the person prefers reduced motion.
 * They are decoration only (hidden from screen readers, never catch taps) and take up no space:
 * the layout is the size of the content in the middle.
 */
export function ListeningRings({
  size,
  rings = 3,
  gap = 28,
  color = colors.sage,
  strength = 0.5,
  children,
}: {
  /** Width of the round content in the middle. */
  size: number;
  rings?: number;
  /** Space between one ring and the next. */
  gap?: number;
  color?: string;
  /** Opacity of the innermost ring; the outer ones fade from there. */
  strength?: number;
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced !== false) return;
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: 6400, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, value]);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <View style={styles.layer} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
        {Array.from({ length: rings }, (_, i) => {
          const d = size + gap * 2 * (i + 1);
          // Each ring swells a little after the one inside it.
          const start = 0.1 + (i / rings) * 0.4;
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                left: (size - d) / 2,
                top: (size - d) / 2,
                width: d,
                height: d,
                borderRadius: d / 2,
                borderWidth: 1.5,
                borderColor: color,
                opacity: strength * (1 - i / (rings + 0.5)),
                transform: [
                  { scale: value.interpolate({ inputRange: [0, start, start + 0.2, start + 0.45, 1], outputRange: [1, 1, 1.05, 1, 1] }) },
                ],
              }}
            />
          );
        })}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
});
