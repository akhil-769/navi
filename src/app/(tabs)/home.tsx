import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { HappyMeter } from '@/components/HappyMeter';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { DAILY_MESSAGES, MOODS } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';
import { LoadingState } from '@/components/StateViews';
import { formatLongDate, formatTime, hashString, timeOfDayGreeting } from '@/lib/dates';
import { useActivities } from '@/providers/ActivitiesProvider';
import { useMood } from '@/providers/MoodProvider';
import { useSession } from '@/providers/SessionProvider';

export default function Home() {
  const router = useRouter();
  const { profile, notificationPrefs } = useSession();
  const mood = useMood();
  const activities = useActivities();
  const todayMood = mood.todayEntry ? MOODS.find((m) => m.score === mood.todayEntry!.moodScore) : null;

  const message = DAILY_MESSAGES[hashString(mood.dateKey) % DAILY_MESSAGES.length];
  const firstName = profile?.name.split(' ')[0] ?? '';
  const companion = profile?.companionName || 'NaVi';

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

      <Card tone="blue" style={styles.companionCard} onPress={() => router.navigate('/companion')} accessibilityLabel={`Talk to ${companion}`}>
        <View style={styles.companionIcon}>
          <Icon name="chatbubble-ellipses-outline" size={24} color={colors.forest} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Talk to {companion}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Share what is on your mind. {companion} is here to listen.
          </AppText>
        </View>
        <Icon name="arrow-forward" size={20} color={colors.forest} />
      </Card>

      <SectionHeader title="Today's mood" />
      <Card onPress={() => router.navigate('/mood')} accessibilityLabel="Check in with your mood">
        <View style={styles.row}>
          <Icon name={todayMood?.icon ?? 'happy-outline'} size={24} color={colors.sage} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">
              {todayMood ? `Today you're feeling: ${todayMood.label}` : 'How are you feeling today?'}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {todayMood ? 'Tap to view or update your check-in.' : 'A quick check-in takes a few seconds.'}
            </AppText>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.textFaint} />
        </View>
      </Card>

      <SectionHeader
        title={
          activities.status === 'ready'
            ? `Today's activities · ${activities.completedCount}/${activities.items.length}`
            : "Today's activities"
        }
        actionLabel="Open"
        onAction={() => router.navigate('/activities')}
      />
      <Card onPress={() => router.navigate('/activities')} accessibilityLabel="Open today's activities">
        {activities.status === 'loading' ? (
          <LoadingState />
        ) : (
          activities.items.map((a, i) => (
            <View key={a.templateId} style={[styles.row, i > 0 && styles.activityDivider]}>
              <Icon
                name={a.completed ? 'checkmark-circle' : a.icon}
                size={20}
                color={a.completed ? colors.success : colors.sage}
              />
              <AppText style={{ flex: 1 }} color={a.completed ? colors.textMuted : colors.text}>
                {a.text}
              </AppText>
            </View>
          ))
        )}
      </Card>

      <SectionHeader title="Happy Meter" />
      {mood.status === 'ready' ? (
        <HappyMeter summary={mood.summary} onCheckIn={() => router.navigate('/mood')} showChart={false} />
      ) : mood.status === 'loading' ? (
        <Card>
          <LoadingState />
        </Card>
      ) : (
        <Card>
          <AppText color={colors.textMuted}>{mood.error}</AppText>
          <AppText variant="label" color={colors.sage} onPress={mood.refresh} style={{ marginTop: spacing.sm }}>
            Try again
          </AppText>
        </Card>
      )}

      <Card tone="cream" style={{ marginTop: spacing.xl }} onPress={() => router.push('/reminders')}>
        <View style={styles.row}>
          <Icon
            name={notificationPrefs?.enabled ? 'notifications-outline' : 'notifications-off-outline'}
            size={20}
            color={colors.textMuted}
          />
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
            {notificationPrefs?.enabled
              ? `Daily reminder set for ${formatTime(notificationPrefs.reminderTime)}`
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
