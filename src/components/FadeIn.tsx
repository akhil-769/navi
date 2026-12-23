import { useEffect, useState, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Content that rises gently into place when it first appears (instant with reduced motion). */
export function FadeIn({
  children,
  delay = 0,
  distance = 10,
  style,
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced === null) {
      // Not known yet: show the content anyway if the answer is slow to arrive.
      const t = setTimeout(() => value.setValue(1), 400);
      return () => clearTimeout(t);
    }
    if (reduced) {
      value.setValue(1);
      return;
    }
    const anim = Animated.timing(value, { toValue: 1, duration: 380, delay, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [reduced, value, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: value,
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}
