import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActivityCard } from '@/components/ActivityCard';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { colors, radius, spacing } from '@/constants/theme';
import { useTodayActivities } from '@/hooks/useTodayActivities';

/**
 * Daily activities.
 * Phase 1: today's personalised suggestions with tick-off (kept in memory only).
 * Phase 3 saves completion to Supabase with an offline cache so it survives restarts.
 */
export default function Activities() {
  const activities = useTodayActivities();
  const [done, setDone] = useState<Record<string, boolean>>({});

  const completedCount = activities.filter((a) => done[a.id]).length;
  const progress = activities.length ? completedCount / activities.length : 0;

  return (
    <Screen gradient="calm">
      <AppText variant="title">Today&apos;s activities</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        Small things, no pressure. New suggestions arrive each day.
      </AppText>

      <Card style={{ marginTop: spacing.xl }}>
        <View style={styles.progressHeader}>
          <AppText variant="bodyStrong">Daily progress</AppText>
          <AppText variant="label" color={colors.textMuted}>
            {completedCount} of {activities.length}
          </AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        {activities.length > 0 && completedCount === activities.length && (
          <AppText variant="caption" color={colors.success} style={{ marginTop: spacing.sm }}>
            All done for today. Nicely done.
          </AppText>
        )}
      </Card>

      <View style={styles.list}>
        {activities.length === 0 ? (
          <EmptyState title="No activities yet" message="Finish setting up your profile to get suggestions." />
        ) : (
          activities.map((a) => (
            <ActivityCard
              key={a.id}
              text={a.text}
              icon={a.icon}
              completed={!!done[a.id]}
              onToggle={() => setDone((d) => ({ ...d, [a.id]: !d[a.id] }))}
            />
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.sageSoft, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.sage, borderRadius: radius.pill },
  list: { gap: spacing.md, marginTop: spacing.xl },
});
