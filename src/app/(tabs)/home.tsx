import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { HappyMeter } from '@/components/HappyMeter';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { DAILY_MESSAGES } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import { useTodayActivities } from '@/hooks/useTodayActivities';
import { formatLongDate, hashString, timeOfDayGreeting, toLocalDateKey } from '@/lib/dates';
import { weeklySummary } from '@/lib/moodStats';
import { useSession } from '@/providers/SessionProvider';
import type { MoodEntry } from '@/types';

export default function Home() {
  const router = useRouter();
  const { profile, notificationPrefs } = useSession();
  const activities = useTodayActivities();

  // Mood entries are loaded from Supabase in Phase 3. Until then there are none, never fake ones.
  const moodEntries: MoodEntry[] = [];
  const summary = weeklySummary(moodEntries);

  const message = DAILY_MESSAGES[hashString(toLocalDateKey()) % DAILY_MESSAGES.length];
  const firstName = profile?.name.split(' ')[0] ?? '';

  return (
    <Screen gradient="calm">
      <AppText variant="caption" color={colors.textMuted}>
        {formatLongDate()}
      </AppText>
      <AppText variant="title" style={{ marginTop: spacing.xs }}>
        {timeOfDayGreeting()}, {firstName}.
      </AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.sm }}>
        {message}
      </AppText>

      <Card tone="blue" style={styles.companionCard} onPress={() => router.navigate('/companion')} accessibilityLabel="Talk to NaVi">
        <View style={styles.companionIcon}>
          <Icon name="chatbubble-ellipses-outline" size={24} color={colors.forest} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Talk to NaVi</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Share what is on your mind. NaVi is here to listen.
          </AppText>
        </View>
        <Icon name="arrow-forward" size={20} color={colors.forest} />
      </Card>

      <SectionHeader title="Today's mood" />
      <Card onPress={() => router.navigate('/mood')} accessibilityLabel="Check in with your mood">
        <View style={styles.row}>
          <Icon name="happy-outline" size={24} color={colors.sage} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">
              {summary.todayScore ? 'You checked in today' : 'How are you feeling today?'}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              A quick check-in takes a few seconds.
            </AppText>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.textFaint} />
        </View>
      </Card>

      <SectionHeader
        title="Today's activities"
        actionLabel="See all"
        onAction={() => router.navigate('/activities')}
      />
      <Card>
        {activities.map((a, i) => (
          <View key={a.id} style={[styles.row, i > 0 && styles.activityDivider]}>
            <Icon name={a.icon} size={20} color={colors.sage} />
            <AppText style={{ flex: 1 }}>{a.text}</AppText>
          </View>
        ))}
      </Card>

      <SectionHeader title="Happy Meter" />
      <HappyMeter summary={summary} onCheckIn={() => router.navigate('/mood')} showChart={false} />

      <Card tone="cream" style={{ marginTop: spacing.xl }} onPress={() => router.navigate('/profile')}>
        <View style={styles.row}>
          <Icon
            name={notificationPrefs?.enabled ? 'notifications-outline' : 'notifications-off-outline'}
            size={20}
            color={colors.textMuted}
          />
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
            {notificationPrefs?.enabled
              ? `Daily reminder set for ${notificationPrefs.reminderTime}`
              : 'Daily reminders are off'}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  companionCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  companionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  activityDivider: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
