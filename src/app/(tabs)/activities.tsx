import { StyleSheet, View } from 'react-native';

import { ActivityCard } from '@/components/ActivityCard';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { LoadingState } from '@/components/StateViews';
import { colors, radius, spacing } from '@/constants/theme';
import { useActivities } from '@/providers/ActivitiesProvider';

/** Daily activities: three small suggestions a day, with progress that is saved and synced. */
export default function Activities() {
  const { status, items, completedCount, weekCompleted, pendingSync, offline, toggle } = useActivities();
  const progress = items.length ? completedCount / items.length : 0;

  return (
    <Screen gradient="calm">
      <AppText variant="title">Today&apos;s activities</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        Small things, no pressure. New suggestions arrive each day.
      </AppText>

      {status === 'loading' ? (
        <LoadingState message="Getting today's activities…" />
      ) : (
        <>
          <Card style={{ marginTop: spacing.xl }}>
            <View style={styles.progressHeader}>
              <AppText variant="bodyStrong">Daily progress</AppText>
              <AppText variant="label" color={colors.textMuted}>
                {completedCount} of {items.length}
              </AppText>
            </View>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: items.length, now: completedCount }}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
            {items.length > 0 && completedCount === items.length && (
              <AppText variant="caption" color={colors.success} style={{ marginTop: spacing.sm }}>
                All done for today. Nicely done.
              </AppText>
            )}
            {weekCompleted !== null && (
              <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
                {weekCompleted} {weekCompleted === 1 ? 'activity' : 'activities'} completed in the last 7 days
              </AppText>
            )}
          </Card>

          {offline && (
            <View style={styles.syncNote} accessibilityRole="alert">
              <Icon name="cloud-offline-outline" size={18} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
                {pendingSync
                  ? "You're offline. Your progress is saved on this phone and will sync automatically."
                  : "You're offline. Showing your saved activities."}
              </AppText>
            </View>
          )}

          <View style={styles.list}>
            {items.map((a) => (
              <ActivityCard
                key={a.templateId}
                text={a.text}
                icon={a.icon}
                completed={a.completed}
                onToggle={() => toggle(a.templateId)}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.sageSoft, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.sage, borderRadius: radius.pill },
  list: { gap: spacing.md, marginTop: spacing.xl },
  syncNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.creamDeep,
  },
});
