import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

type Blob = { color: string; size: number; top: `${number}%`; left: `${number}%`; drift: number; duration: number };

const BLOBS: Blob[] = [
  { color: colors.sage, size: 260, top: '-8%', left: '-20%', drift: 26, duration: 11000 },
  { color: colors.blue, size: 220, top: '30%', left: '62%', drift: 32, duration: 14000 },
  { color: colors.sageLight, size: 300, top: '68%', left: '-10%', drift: 22, duration: 17000 },
];

/**
 * Soft, slowly drifting shapes behind a screen, like light moving across a wall.
 * Purely decorative: hidden from screen readers, never catches taps, and still when the
 * person prefers reduced motion.
 */
export function FloatingBlobs({ opacity = 0.22 }: { opacity?: number }) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => BLOBS.map(() => new Animated.Value(0)));

  useEffect(() => {
    if (reduced !== false) return;
    const loops = progress.map((value, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration: BLOBS[i].duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: BLOBS[i].duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [reduced, progress]);

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      {BLOBS.map((b, i) => {
        const p = progress[i];
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              top: b.top,
              left: b.left,
              width: b.size,
              height: b.size,
              borderRadius: b.size / 2,
              backgroundColor: b.color,
              opacity,
              transform: [
                { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
                { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -b.drift * 0.8] }) },
                { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
