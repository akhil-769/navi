import { View } from 'react-native';

import { colors } from '@/constants/theme';
import type { MoodScore } from '@/types';

/** How far each mouth curves: below zero is a frown, zero a straight line. */
const CURVE: Record<MoodScore, number> = { 1: -0.2, 2: -0.1, 3: 0, 4: 0.12, 5: 0.24 };

/**
 * NaVi's own mood faces, drawn so they look the same on every device. Decoration only: a label with the
 * mood in words always stands beside them.
 */
export function MoodFace({ score, size = 28, color = colors.ink }: { score: MoodScore; size?: number; color?: string }) {
  const line = Math.max(1.5, size * 0.075);
  const eye = size * 0.12;
  const curve = CURVE[score];
  const width = size * (score === 5 ? 0.56 : 0.44);
  const height = Math.max(line, Math.abs(curve) * size + line);
  const round = { borderRadius: width / 2 };
  return (
    <View style={{ width: size, height: size }} aria-hidden accessible={false} importantForAccessibility="no-hide-descendants">
      {[0.3, 0.7].map((x) => (
        <View
          key={x}
          style={{ position: 'absolute', left: size * x - eye / 2, top: size * 0.28, width: eye, height: eye * 1.35, borderRadius: eye, backgroundColor: color }}
        />
      ))}
      {/* The mouth is a slice of an outlined oval: its lower half smiles, its upper half frowns. */}
      <View style={{ position: 'absolute', left: (size - width) / 2, top: size * (curve < 0 ? 0.58 : 0.57), width, height, overflow: 'hidden' }}>
        {curve === 0 ? (
          <View style={{ height: line, borderRadius: line, backgroundColor: color }} />
        ) : (
          <View
            style={[
              { position: 'absolute', left: 0, width, height: height * 2, borderWidth: line, borderColor: color },
              round,
              curve > 0 ? { bottom: 0 } : { top: 0 },
              score === 5 && { backgroundColor: color },
            ]}
          />
        )}
      </View>
    </View>
  );
}
