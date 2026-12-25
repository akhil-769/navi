import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MoodFace } from '@/components/MoodFace';
import { MOODS } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import { formatEntryDate } from '@/lib/dates';
import { ENERGY_OPTIONS, SLEEP_OPTIONS, STRESS_OPTIONS } from '@/lib/wellness';
import type { MoodEntry } from '@/types';

export function MoodHistoryItem({ entry, isToday }: { entry: MoodEntry; isToday: boolean }) {
  const mood = MOODS.find((m) => m.score === entry.moodScore)!;
  return (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: colors.mood[entry.moodScore] }]}>
        <MoodFace score={mood.score} size={26} />
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong">{mood.label}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {isToday ? 'Today' : formatEntryDate(entry.entryDate)}
          </AppText>
        </View>
        {wellnessLine(entry) ? (
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.xxs }}>
            {wellnessLine(entry)}
          </AppText>
        ) : null}
        {entry.reflectionAnswer ? (
          <AppText color={colors.textMuted} style={{ marginTop: spacing.xxs }}>
            <AppText variant="label" color={colors.textMuted}>
              {entry.reflectionQuestion ? `${entry.reflectionQuestion} ` : ''}
            </AppText>
            {entry.reflectionAnswer}
          </AppText>
        ) : null}
        {entry.note ? (
          <AppText color={colors.textMuted} style={{ marginTop: spacing.xxs }}>
            {entry.note}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const label = (options: { value: number; label: string }[], v: number | null, suffix: string) => {
  const o = options.find((x) => x.value === v);
  return o ? `${o.label} ${suffix}`.trim() : null;
};

function wellnessLine(e: MoodEntry): string {
  return [
    label(ENERGY_OPTIONS, e.energy, 'energy'),
    e.sleepQuality ? `Slept ${label(SLEEP_OPTIONS, e.sleepQuality, '')?.toLowerCase()}` : null,
    label(STRESS_OPTIONS, e.stress, 'stress'),
  ]
    .filter(Boolean)
    .join(' · ');
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md },
  badge: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
});
