import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MOODS } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import type { MoodScore } from '@/types';

type Props = {
  value: MoodScore | null;
  onChange: (score: MoodScore) => void;
  disabled?: boolean;
};

/** Five-point mood selector. */
export function MoodPicker({ value, onChange, disabled }: Props) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {MOODS.map((m) => {
        const selected = value === m.score;
        return (
          <Pressable
            key={m.score}
            disabled={disabled}
            onPress={() => onChange(m.score)}
            accessibilityRole="radio"
            accessibilityLabel={m.label}
            aria-checked={selected}
            accessibilityState={{ checked: selected, disabled }}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}>
            <View
              style={[
                styles.bubble,
                { backgroundColor: selected ? colors.mood[m.score] : `${colors.mood[m.score]}40` },
                selected && styles.bubbleSelected,
              ]}>
              <AppText style={styles.emoji} accessible={false}>
                {m.emoji}
              </AppText>
            </View>
            <AppText
              variant="caption"
              color={selected ? colors.forest : colors.textMuted}
              center
              style={styles.label}>
              {m.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  item: { flex: 1, alignItems: 'center', gap: spacing.xs },
  bubble: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  bubbleSelected: { borderColor: colors.forest },
  emoji: { fontSize: 26, lineHeight: 32 },
  label: { fontSize: 13, lineHeight: 17 },
});
