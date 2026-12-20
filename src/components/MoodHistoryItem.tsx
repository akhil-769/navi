import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MOODS } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import { formatEntryDate } from '@/lib/dates';
import type { MoodEntry } from '@/types';

export function MoodHistoryItem({ entry, isToday }: { entry: MoodEntry; isToday: boolean }) {
  const mood = MOODS.find((m) => m.score === entry.moodScore)!;
  return (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: colors.mood[entry.moodScore] }]}>
        <AppText style={styles.emoji} accessible={false}>
          {mood.emoji}
        </AppText>
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong">{mood.label}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {isToday ? 'Today' : formatEntryDate(entry.entryDate)}
          </AppText>
        </View>
        {entry.note ? (
          <AppText color={colors.textMuted} style={{ marginTop: spacing.xxs }}>
            {entry.note}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md },
  badge: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 20, lineHeight: 26 },
  text: { flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
});
