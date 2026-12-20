import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { DEFAULT_COMPANION_NAME } from '@/constants/content';
import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { friendlyError } from '@/lib/errors';
import { buildMemoryLane, defaultMonthOffset, monthRange, type MemoryLane as Lane } from '@/lib/memoryLane';
import { useSession } from '@/providers/SessionProvider';
import { countCompletedBefore } from '@/services/activities';
import { listMemoriesBetween } from '@/services/memories';
import { fetchMoodBetween } from '@/services/mood';

const OLDEST_OFFSET = -12;

/** 🌿 Memory Lane: a gentle look back on a month, built only from what really happened. */
export default function MemoryLane() {
  const { profile } = useSession();
  const companion = profile?.companionName || DEFAULT_COMPANION_NAME;
  const [offset, setOffset] = useState(defaultMonthOffset());
  const [attempt, setAttempt] = useState(0);
  // Results are tagged with what they were loaded for, so switching months never shows stale data.
  const key = `${offset}|${companion}|${attempt}`;
  const [result, setResult] = useState<{ key: string; lane?: Lane; error?: string } | null>(null);
  const month = monthRange(offset);

  useEffect(() => {
    let cancelled = false;
    const m = monthRange(offset);
    const prev = monthRange(offset - 1);
    Promise.all([
      fetchMoodBetween(m.fromKey, m.toKey),
      fetchMoodBetween(prev.fromKey, prev.toKey),
      countCompletedBefore(m.toKey, m.fromKey),
      // Memories are optional: a server without them still shows the rest.
      listMemoriesBetween(m.start.toISOString(), new Date(m.start.getFullYear(), m.start.getMonth() + 1, 1).toISOString()).catch(
        () => [],
      ),
    ])
      .then(([moods, previousMoods, stepsDone, memories]) => {
        if (cancelled) return;
        const lane = buildMemoryLane({
          month: m,
          previousMonth: prev,
          moods,
          previousMoods,
          stepsDone,
          memories,
          companionName: companion,
          isCurrentMonth: offset === 0,
        });
        setResult({ key, lane });
      })
      .catch((e) => !cancelled && setResult({ key, error: friendlyError(e, 'We could not load this month.') }));
    return () => {
      cancelled = true;
    };
  }, [key, offset, companion]);
  const lane = result?.key === key ? (result.lane ?? null) : null;
  const error = result?.key === key ? (result.error ?? null) : null;

  return (
    <Screen gradient="evening" edges={['bottom']}>
      <View style={styles.monthRow}>
        <MonthButton
          icon="chevron-back"
          label="Previous month"
          disabled={offset <= OLDEST_OFFSET}
          onPress={() => setOffset((o) => o - 1)}
        />
        <AppText variant="title" center style={{ flex: 1 }} accessibilityRole="header">
          {month.label}
        </AppText>
        <MonthButton icon="chevron-forward" label="Next month" disabled={offset >= 0} onPress={() => setOffset((o) => o + 1)} />
      </View>

      {error ? (
        <View style={{ marginTop: spacing.xl }}>
          <ErrorState message={error} onRetry={() => setAttempt((a) => a + 1)} />
        </View>
      ) : !lane ? (
        <LoadingState message="Looking back…" />
      ) : !lane.hasData ? (
        <Card style={{ marginTop: spacing.xl }}>
          <AppText variant="bodyStrong">A quiet month</AppText>
          <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
            There are no check-ins or steps from {month.shortLabel} yet. When there are, your Memory Lane will
            gather them here. No pressure.
          </AppText>
        </Card>
      ) : (
        <>
          {lane.lines.length > 0 && (
            <Card style={{ marginTop: spacing.xl, gap: spacing.sm }}>
              <AppText variant="label" color={colors.textMuted}>
                🌿 Your month{offset === 0 ? ' so far' : ''}
              </AppText>
              {lane.lines.map((l, i) => (
                <AppText key={i}>{l}</AppText>
              ))}
            </Card>
          )}

          {lane.learned.length > 0 && (
            <Card style={{ marginTop: spacing.lg, gap: spacing.sm }}>
              <AppText variant="label" color={colors.textMuted}>
                💛 New things {companion} learned about you
              </AppText>
              {lane.learned.map((l, i) => (
                <AppText key={i}>• {l}</AppText>
              ))}
            </Card>
          )}

          {lane.answers.length > 0 && (
            <Card tone="cream" style={{ marginTop: spacing.lg, gap: spacing.md }}>
              <AppText variant="label" color={colors.textMuted}>
                ✍️ In your own words
              </AppText>
              {lane.answers.map((a, i) => (
                <View key={i} style={{ gap: spacing.xxs }}>
                  <AppText variant="caption" color={colors.textMuted}>
                    {a.date}
                    {a.question ? ` · ${a.question}` : ''}
                  </AppText>
                  <AppText style={styles.quote}>“{a.answer}”</AppText>
                </View>
              ))}
            </Card>
          )}
        </>
      )}

      <AppText variant="caption" color={colors.textFaint} style={{ marginTop: spacing.xl }}>
        Built only from your own check-ins, steps and memories. Only you can see it.
      </AppText>
    </Screen>
  );
}

function MonthButton(props: { icon: string; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled }}
      style={[styles.monthButton, props.disabled && { opacity: 0.3 }]}>
      <Icon name={props.icon} size={22} color={colors.forest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  monthButton: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  quote: { fontStyle: 'italic' },
});
