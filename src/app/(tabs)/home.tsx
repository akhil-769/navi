import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { FadeIn } from '@/components/FadeIn';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { LoadingState } from '@/components/StateViews';
import { DAILY_MESSAGES, DEFAULT_COMPANION_NAME, FALLBACK_JOKES, MOOD_SCORE_DISCLAIMER, MOODS } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import { dayPart, formatLongDate, greetingQuestion, hashString, timeOfDayGreeting, weekStartKey } from '@/lib/dates';
import { monthRange } from '@/lib/memoryLane';
import { weeklyReflection } from '@/lib/reflection';
import { useActivities } from '@/providers/ActivitiesProvider';
import { useMood } from '@/providers/MoodProvider';
import { useSession } from '@/providers/SessionProvider';
import { fetchJokeOfDay, fetchWeeklyReflection } from '@/services/extras';

/**
 * Home, kept simple on purpose: a greeting, a way to talk, today's small steps,
 * the Happy Meter and a reflection on the week written in words.
 */
export default function Home() {
  const router = useRouter();
  const { profile } = useSession();
  const mood = useMood();
  const activities = useActivities();

  const firstName = profile?.name.split(' ')[0] ?? '';
  const companion = profile?.companionName || DEFAULT_COMPANION_NAME;
  const todayMood = mood.todayEntry ? MOODS.find((m) => m.score === mood.todayEntry!.moodScore) : null;
  const message = DAILY_MESSAGES[hashString(mood.dateKey) % DAILY_MESSAGES.length];

  const reflection = useMemo(
    () => weeklyReflection(mood.entries, activities.weekCompleted, companion),
    [mood.entries, activities.weekCompleted, companion],
  );

  // 😂 Joke of the day and 📊 the week in words, written for this person on the server.
  // Each result is tagged with what it was for, so a stale answer is never shown for a new day.
  const weekKey = weekStartKey();
  const [joke, setJoke] = useState<{ day: string; text: string | null } | null>(null);
  const [aiReflection, setAiReflection] = useState<{ week: string; text: string | null } | null>(null);
  const profileReady = !!profile;
  useEffect(() => {
    if (!profileReady) return;
    let active = true;
    const day = mood.dateKey;
    void fetchJokeOfDay(day).then((text) => active && setJoke({ day, text }));
    return () => {
      active = false;
    };
  }, [mood.dateKey, profileReady]);
  useEffect(() => {
    if (!profileReady) return;
    let active = true;
    const week = weekKey;
    void fetchWeeklyReflection(week).then((text) => active && setAiReflection({ week, text }));
    return () => {
      active = false;
    };
  }, [weekKey, profileReady, mood.todayEntry?.moodScore]);
  const jokeText =
    joke?.day === mood.dateKey
      ? (joke.text ?? FALLBACK_JOKES[hashString(mood.dateKey + firstName) % FALLBACK_JOKES.length])
      : null;
  const reflectionText = aiReflection?.week === weekKey ? aiReflection.text : null;

  return (
    <Screen gradient={dayPart()}>
      {/* 👋 Greeting */}
      <AppText variant="caption" color={colors.textMuted}>
        {formatLongDate()}
      </AppText>
      <AppText variant="title" style={{ marginTop: spacing.xs }}>
        {timeOfDayGreeting()}, {firstName}.
      </AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        {greetingQuestion()}
      </AppText>

      {/* Talk to the companion */}
      <Card
        tone="blue"
        style={styles.talkCard}
        onPress={() => router.navigate('/companion')}
        accessibilityLabel={`Talk to ${companion}`}>
        <CompanionAvatar name={companion} size={52} breathing />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Talk to {companion}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Whatever is on your mind, I&apos;m listening.
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push('/voice')}
          accessibilityRole="button"
          accessibilityLabel={`Talk out loud with ${companion}`}
          hitSlop={8}
          style={styles.micButton}>
          <Icon name="mic-outline" size={22} color={colors.forest} />
        </Pressable>
      </Card>

      {/* 🌿 Memory Lane, in the first week of a new month */}
      {new Date().getDate() <= 7 && (
        <Card tone="cream" style={{ marginTop: spacing.lg }} onPress={() => router.push('/memory-lane')} accessibilityLabel="Open Memory Lane">
          <View style={styles.row}>
            <AppText style={styles.bigEmoji} accessible={false}>
              🌿
            </AppText>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">Memory Lane</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                A gentle look back on {monthRange(-1).shortLabel}.
              </AppText>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textFaint} />
          </View>
        </Card>
      )}

      {/* 🌱 Today's Growth */}
      {/* 😂 Joke of the day */}
      <Section emoji="😂" title="Joke of the Day" />
      <Card tone="sage">
        {jokeText ? (
          <FadeIn>
            <AppText style={styles.joke}>{jokeText}</AppText>
          </FadeIn>
        ) : (
          <AppText color={colors.textMuted}>{companion} is thinking of something funny…</AppText>
        )}
        <Pressable
          onPress={() => router.navigate({ pathname: '/companion', params: { say: 'Tell me another joke 😄', n: String(Date.now()) } })}
          accessibilityRole="button"
          accessibilityLabel="Ask for another joke"
          style={({ pressed }) => [styles.jokeButton, pressed && { opacity: 0.6 }]}>
          <AppText variant="label" color={colors.forest}>
            Another one 😄
          </AppText>
          <Icon name="chevron-forward" size={16} color={colors.forest} />
        </Pressable>
      </Card>

      <Section emoji="🌱" title="Today's Growth" onPress={() => router.navigate('/activities')} />
      <Card onPress={() => router.navigate('/activities')} accessibilityLabel="Open today's growth">
        <AppText variant="label" color={colors.textMuted}>
          Today&apos;s Focus
        </AppText>
        {activities.status === 'loading' ? (
          <LoadingState />
        ) : (
          activities.items.map((a) => (
            <View key={a.templateId} style={styles.focusRow}>
              <Icon
                name={a.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={a.completed ? colors.success : colors.sage}
              />
              <AppText style={{ flex: 1 }} color={a.completed ? colors.textMuted : colors.text}>
                {a.text}
              </AppText>
            </View>
          ))
        )}
        <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.md }}>
          {message}
        </AppText>
      </Card>

      {/* 😊 Happy Meter */}
      <Section emoji="😊" title="Happy Meter" onPress={() => router.navigate('/mood')} />
      <Card onPress={() => router.navigate('/mood')} accessibilityLabel="Check in with your mood">
        {mood.status === 'loading' ? (
          <LoadingState />
        ) : mood.status === 'error' ? (
          <>
            <AppText color={colors.textMuted}>{mood.error}</AppText>
            <AppText variant="label" color={colors.sage} onPress={mood.refresh} style={{ marginTop: spacing.sm }}>
              Try again
            </AppText>
          </>
        ) : (
          <>
            <View style={styles.row}>
              <AppText style={styles.bigEmoji} accessible={false}>
                {todayMood?.emoji ?? '🌤️'}
              </AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">
                  {todayMood ? `Today feels ${todayMood.label.toLowerCase()}` : 'How are you feeling today?'}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {todayMood ? 'Tap to look back or change it.' : 'A quick check-in takes a few seconds.'}
                </AppText>
              </View>
            </View>
            <View style={styles.week}>
              {mood.summary.days.map((d) => {
                const m = d.score ? MOODS.find((x) => x.score === d.score) : null;
                return (
                  <View
                    key={d.dateKey}
                    style={styles.day}
                    accessible
                    accessibilityLabel={`${d.label}: ${m ? m.label : 'no check-in'}`}>
                    {m ? <AppText style={styles.dayEmoji}>{m.emoji}</AppText> : <View style={styles.emptyDot} />}
                    <AppText variant="caption" color={colors.textFaint} style={styles.dayLabel}>
                      {d.label}
                    </AppText>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </Card>

      {/* 📊 Weekly Reflection */}
      <Section emoji="📊" title="Weekly Reflection" />
      <Card tone="cream">
        {reflectionText ? (
          <FadeIn>
            <AppText>{reflectionText}</AppText>
            <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
              Written by {companion} from your week{profile?.memoryEnabled ? ', including your chats' : ''}. It updates as
              the week goes on.
            </AppText>
          </FadeIn>
        ) : mood.status === 'loading' ? (
          <LoadingState />
        ) : reflection.lines.length ? (
          reflection.lines.map((line, i) => (
            <AppText key={i} style={i > 0 ? { marginTop: spacing.sm } : undefined}>
              {line}
            </AppText>
          ))
        ) : (
          <AppText color={colors.textMuted}>
            Your reflection will appear here after a few check-ins. There&apos;s no rush.
          </AppText>
        )}
        <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.md }}>
          {MOOD_SCORE_DISCLAIMER}
        </AppText>
      </Card>
    </Screen>
  );
}

function Section({ emoji, title, onPress }: { emoji: string; title: string; onPress?: () => void }) {
  const content = (
    <>
      <AppText variant="heading" accessibilityRole="header">
        {emoji} {title}
      </AppText>
      {onPress && <Icon name="chevron-forward" size={18} color={colors.textFaint} />}
    </>
  );
  if (!onPress) return <View style={styles.section}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Open ${title}`} style={styles.section}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  joke: { fontSize: 17, lineHeight: 25 },
  jokeButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md, alignSelf: 'flex-start', minHeight: 32 },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  talkCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    minHeight: 32,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  focusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  bigEmoji: { fontSize: 32, lineHeight: 40 },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  day: { alignItems: 'center', gap: spacing.xxs, flex: 1 },
  dayEmoji: { fontSize: 18, lineHeight: 24 },
  emptyDot: { width: 10, height: 10, marginVertical: 7, borderRadius: radius.pill, backgroundColor: colors.border },
  dayLabel: { fontSize: 11, lineHeight: 14 },
});
