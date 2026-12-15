import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/StateViews';
import { WeeklyMoodChart } from '@/components/WeeklyMoodChart';
import { MOOD_SCORE_DISCLAIMER, MOODS } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import type { WeeklySummary } from '@/lib/moodStats';

type Props = {
  summary: WeeklySummary;
  onCheckIn?: () => void;
  showChart?: boolean;
};

/** Happy Meter: today's mood, weekly average, check-in count and trend, all from real entries. */
export function HappyMeter({ summary, onCheckIn, showChart = true }: Props) {
  if (summary.checkInCount === 0) {
    return (
      <Card>
        <EmptyState
          icon="analytics-outline"
          title="Your Happy Meter is waiting"
          message="Check in with your mood and your weekly overview will appear here."
          actionLabel={onCheckIn ? 'Check in now' : undefined}
          onAction={onCheckIn}
        />
      </Card>
    );
  }

  const todayLabel = summary.todayScore
    ? MOODS.find((m) => m.score === summary.todayScore)?.label
    : 'Not yet';

  return (
    <Card>
      <View style={styles.stats}>
        <Stat label="Today" value={todayLabel ?? '-'} />
        <Stat label="Weekly average" value={summary.weeklyAverage ? `${summary.weeklyAverage} / 5` : '-'} />
        <Stat label="Check-ins" value={`${summary.checkInCount} / 7`} />
      </View>
      {showChart && (
        <View style={{ marginTop: spacing.lg }}>
          <WeeklyMoodChart days={summary.days} />
        </View>
      )}
      <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.md }}>
        {MOOD_SCORE_DISCLAIMER}
      </AppText>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  stat: { flex: 1, gap: spacing.xxs },
});
