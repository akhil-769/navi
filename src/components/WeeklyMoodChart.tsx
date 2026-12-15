import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radius, spacing } from '@/constants/theme';
import type { DayPoint } from '@/lib/moodStats';

const CHART_HEIGHT = 110;

/** Simple 7-day bar chart. Days without a check-in show an empty dot, never a made-up value. */
export function WeeklyMoodChart({ days }: { days: DayPoint[] }) {
  return (
    <View style={styles.row} accessibilityLabel="Mood over the last seven days">
      {days.map((d) => (
        <View key={d.dateKey} style={styles.col}>
          <View style={styles.track}>
            {d.score ? (
              <View
                style={[
                  styles.bar,
                  { height: (d.score / 5) * CHART_HEIGHT, backgroundColor: colors.mood[d.score] },
                ]}
              />
            ) : (
              <View style={styles.dot} />
            )}
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            {d.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  col: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: { height: CHART_HEIGHT, justifyContent: 'flex-end', alignItems: 'center', width: '100%' },
  bar: { width: '70%', maxWidth: 28, borderRadius: radius.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
});
