import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActivityCard } from '@/components/ActivityCard';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { LoadingState } from '@/components/StateViews';
import { colors, radius, spacing } from '@/constants/theme';
import { useAppWidth, useWide } from '@/hooks/useAppWidth';
import { useActivities } from '@/providers/ActivitiesProvider';

/** Today's Growth: three small suggestions a day, with progress that is saved and synced. */
export default function Activities() {
  const { status, items, completedCount, weekCompleted, pendingSync, offline, toggle } = useActivities();
  const progress = items.length ? completedCount / items.length : 0;
  const router = useRouter();
  // Side by side only on laptops where each step has room for its words.
  const width = useAppWidth();
  const wide = useWide() && width >= 960;

  return (
    <Screen gradient="calm" wide>
      <AppText variant="title">Today&apos;s Growth</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        A few small steps for today. No pressure, and fresh ones arrive tomorrow.
      </AppText>

      {status === 'loading' ? (
        <LoadingState message="Getting today's steps…" />
      ) : (
        <>
          <Card style={{ marginTop: spacing.xl }}>
            <View style={styles.progressHeader}>
              <AppText variant="bodyStrong">Today&apos;s Focus</AppText>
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
                That&apos;s everything for today. Well done for looking after yourself.
              </AppText>
            )}
            {weekCompleted !== null && weekCompleted > 0 && (
              <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
                {weekCompleted >= 10
                  ? "You've been steady with your small steps this week."
                  : weekCompleted >= 4
                    ? "You've made room for several small steps this week."
                    : "You've taken a few small steps this week. They count."}
              </AppText>
            )}
          </Card>

          {offline && (
            <View style={styles.syncNote} accessibilityRole="alert">
              <Icon name="cloud-offline-outline" size={18} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
                {pendingSync
                  ? "You're offline. Your progress is saved on this phone and will sync automatically."
                  : "You're offline. Showing your saved steps."}
              </AppText>
            </View>
          )}

          <View style={[styles.list, wide && styles.listWide]}>
            {items.map((a) => (
              <View key={a.templateId} style={wide && styles.step}>
                <ActivityCard
                  text={a.text}
                  icon={a.icon}
                  completed={a.completed}
                  onToggle={() => toggle(a.templateId)}
                />
              </View>
            ))}
          </View>

          <Card
            tone="sky"
            style={{ marginTop: spacing.xl }}
            onPress={() => router.push('/games')}
            accessibilityLabel="Open calm toys">
            <View style={styles.progressHeader}>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">Need a little break?</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Zen sand garden, breathing bubble, bubble wrap and a fidget spinner.
                </AppText>
              </View>
              <Icon name="chevron-forward" size={20} color={colors.textMuted} />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.skyLight, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.royal, borderRadius: radius.pill },
  listWide: { flexDirection: 'row', gap: spacing.lg },
  step: { flex: 1 },
  list: { gap: spacing.md, marginTop: spacing.xl },
  syncNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.paperDeep,
  },
});
