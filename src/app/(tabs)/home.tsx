import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Columns } from '@/components/Columns';
import { Card } from '@/components/Card';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { FadeIn } from '@/components/FadeIn';
import { Icon } from '@/components/Icon';
import { ListeningRings } from '@/components/ListeningRings';
import { Logo } from '@/components/Logo';
import { MoodFace } from '@/components/MoodFace';
import { Screen } from '@/components/Screen';
import { LoadingState } from '@/components/StateViews';
import {
  DAILY_MESSAGES,
  DEFAULT_COMPANION_NAME,
  FALLBACK_JOKES,
  MOOD_SCORE_DISCLAIMER,
  MOODS,
} from '@/constants/content';
import { colors, gradients, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useWide } from '@/hooks/useAppWidth';
import { dayPart, formatLongDate, greetingQuestion, hashString, timeOfDayGreeting, weekStartKey } from '@/lib/dates';
import { monthRange } from '@/lib/memoryLane';
import { weeklyReflection } from '@/lib/reflection';
import { withoutEmoji } from '@/lib/text';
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
  const wide = useWide();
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

  // Joke of the day and the week in words, written for this person on the server.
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
      ? (joke.text && withoutEmoji(joke.text)) ||
        FALLBACK_JOKES[hashString(mood.dateKey + firstName) % FALLBACK_JOKES.length]
      : null;
  const reflectionText = aiReflection?.week === weekKey ? aiReflection.text && withoutEmoji(aiReflection.text) : null;

  return (
    <Screen gradient={dayPart()} wide>
      {!wide && (
        <View style={styles.brand}>
          <Logo size={40} />
        </View>
      )}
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
      <View style={styles.talk}>
        <LinearGradient
          colors={gradients.dusk}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Pressable
          onPress={() => router.navigate('/companion')}
          accessibilityRole="button"
          accessibilityLabel={`Talk to ${companion}`}
          style={({ pressed }) => [styles.talkMain, pressed && { opacity: 0.85 }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="title" color={colors.white}>
              Talk to {companion}
            </AppText>
            <AppText color={colors.skyLight} style={{ marginTop: spacing.xs }}>
              Whatever is on your mind, I&apos;m listening.
            </AppText>
          </View>
          <ListeningRings size={64} rings={4} gap={20} color={colors.white} strength={0.4}>
            <CompanionAvatar name={companion} size={64} breathing />
          </ListeningRings>
        </Pressable>
        <Pressable
          onPress={() => router.push('/voice')}
          accessibilityRole="button"
          accessibilityLabel={`Talk out loud with ${companion}`}
          style={({ pressed }) => [styles.voiceButton, pressed && { opacity: 0.85 }]}>
          <Icon name="mic-outline" size={20} color={colors.ink} />
          <AppText variant="label">Talk out loud</AppText>
        </Pressable>
      </View>

      {/* Memory Lane, in the first week of a new month */}
      {new Date().getDate() <= 7 && (
        <Card
          tone="paper"
          style={{ marginTop: spacing.lg }}
          onPress={() => router.push('/memory-lane')}
          accessibilityLabel="Open Memory Lane">
          <View style={styles.row}>
            <Icon name="leaf-outline" size={26} color={colors.royal} />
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

      <Columns>
        <>
          {/* Joke of the day: set straight on the page, like a note, so it does not compete with the panels */}
          <Section title="Joke of the Day" />
          <View>
            {jokeText ? (
              <FadeIn>
                <AppText style={styles.joke}>{jokeText}</AppText>
                {!joke?.text && (
                  <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.xs }}>
                    From NaVi&apos;s own joke book.
                  </AppText>
                )}
              </FadeIn>
            ) : (
              <AppText color={colors.textMuted}>{companion} is thinking of something funny…</AppText>
            )}
            <Pressable
              onPress={() =>
                router.navigate({
                  pathname: '/companion',
                  params: { say: 'Tell me another joke', n: String(Date.now()) },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Ask for another joke"
              style={({ pressed }) => [styles.jokeButton, pressed && { opacity: 0.6 }]}>
              <AppText variant="label" color={colors.ink}>
                Another one
              </AppText>
              <Icon name="chevron-forward" size={16} color={colors.ink} />
            </Pressable>
          </View>

          <Section title="Today's Growth" onPress={() => router.navigate('/activities')} />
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
                    color={a.completed ? colors.success : colors.control}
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
        </>
        <>
          {/* Happy Meter */}
          <Section title="Happy Meter" onPress={() => router.navigate('/mood')} />
          <Card onPress={() => router.navigate('/mood')} accessibilityLabel="Check in with your mood">
            {mood.status === 'loading' ? (
              <LoadingState />
            ) : mood.status === 'error' ? (
              <>
                <AppText color={colors.textMuted}>{mood.error}</AppText>
                <AppText variant="label" color={colors.royal} onPress={mood.refresh} style={{ marginTop: spacing.sm }}>
                  Try again
                </AppText>
              </>
            ) : (
              <>
                <View style={styles.row}>
                  <View
                    style={[
                      styles.moodBadge,
                      { backgroundColor: todayMood ? colors.mood[todayMood.score] : colors.skySoft },
                    ]}>
                    <MoodFace score={todayMood?.score ?? 4} size={30} />
                  </View>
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
                        {m ? <MoodFace score={m.score} size={24} /> : <View style={styles.emptyDot} />}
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

          {/* Weekly Reflection */}
          <Section title="Weekly Reflection" />
          <Card tone="paper">
            {reflectionText ? (
              <FadeIn>
                <AppText>{reflectionText}</AppText>
                <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
                  Written by {companion} from your week{profile?.memoryEnabled ? ', including your chats' : ''}. It
                  updates as the week goes on.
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
        </>
      </Columns>
    </Screen>
  );
}

function Section({ title, onPress }: { title: string; onPress?: () => void }) {
  const content = (
    <>
      <AppText variant="heading" accessibilityRole="header">
        {title}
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
  brand: { alignSelf: 'flex-start', marginBottom: spacing.lg },
  joke: { fontSize: 20, lineHeight: 29 },
  jokeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    minHeight: MIN_TOUCH,
  },
  talk: { borderRadius: radius.xl, overflow: 'hidden', marginTop: spacing.xl, padding: spacing.xl },
  talkMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xl,
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  focusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  moodBadge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  day: { alignItems: 'center', gap: spacing.xxs, flex: 1 },
  emptyDot: { width: 10, height: 10, marginVertical: 7, borderRadius: radius.pill, backgroundColor: colors.border },
  dayLabel: { fontSize: 13, lineHeight: 17 },
});
