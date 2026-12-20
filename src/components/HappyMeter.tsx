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

/** Happy Meter: today's mood, the week in a word, check-ins and trend, all from real entries (no scores shown). */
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

  const today = summary.todayScore ? MOODS.find((m) => m.score === summary.todayScore) : null;
  // The week in a word: the mood closest to the average of the real check-ins.
  const weekMood = summary.weeklyAverage ? MOODS.find((m) => m.score === Math.round(summary.weeklyAverage!)) : null;

  return (
    <Card>
      <View style={styles.stats}>
        <Stat label="Today" value={today ? `${today.emoji} ${today.label}` : 'Not yet'} />
        <Stat label="This week" value={weekMood ? `Mostly ${weekMood.label.toLowerCase()}` : '-'} />
        <Stat label="Checked in" value={`${summary.checkInCount} of 7 days`} />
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
