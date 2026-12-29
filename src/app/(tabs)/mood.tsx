import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Columns } from '@/components/Columns';
import { Card } from '@/components/Card';
import { ChoiceChips } from '@/components/ChoiceChips';
import { HappyMeter } from '@/components/HappyMeter';
import { Icon } from '@/components/Icon';
import { MoodHistoryItem } from '@/components/MoodHistoryItem';
import { MoodPicker } from '@/components/MoodPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { config } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { toLocalDateKey } from '@/lib/dates';
import { dailyQuestion, ENERGY_OPTIONS, SLEEP_OPTIONS, STRESS_OPTIONS, YESTERDAY_OPTIONS } from '@/lib/wellness';
import { useMood } from '@/providers/MoodProvider';
import { useSession } from '@/providers/SessionProvider';
import { fetchDay } from '@/services/activities';
import type { Level, MoodEntry, MoodScore, YesterdaySteps } from '@/types';

const PAGE = 10;

/** Daily wellness check: mood plus optional energy, sleep, stress, yesterday's step and a question. */
export default function Mood() {
  const { status, error, entries, todayEntry, summary, dateKey, refresh } = useMood();
  const [shown, setShown] = useState(PAGE);

  return (
    <Screen keyboard gradient="calm" wide>
      <AppText variant="title">How are you feeling?</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        {todayEntry
          ? 'You have checked in today. You can update it until the day ends.'
          : 'One check-in a day. It only takes a few seconds.'}
      </AppText>

      {status === 'loading' && <LoadingState message="Loading your check-ins…" />}
      {status === 'error' && (
        <View style={{ marginTop: spacing.xl }}>
          <ErrorState message={error ?? 'Something went wrong.'} onRetry={refresh} />
        </View>
      )}

      {status === 'ready' && (
        <Columns>
          <>
            {/* Starts from today's saved values; re-mounts (empty) when a new day begins. */}
            <CheckInForm key={dateKey} todayEntry={todayEntry} />
          </>
          <>
            <SectionHeader title="This week" />
            <HappyMeter summary={summary} />

            <SectionHeader title="Previous entries" />
            <Card>
              {entries.length === 0 ? (
                <EmptyState
                  icon="journal-outline"
                  title="No entries yet"
                  message="Your check-ins and notes will appear here."
                />
              ) : (
                <>
                  {entries.slice(0, shown).map((e, i) => (
                    <View key={e.id} style={i > 0 && styles.divider}>
                      <MoodHistoryItem entry={e} isToday={e.entryDate === dateKey} />
                    </View>
                  ))}
                  {entries.length > shown && (
                    <PrimaryButton
                      title="Show more"
                      variant="ghost"
                      compact
                      onPress={() => setShown((n) => n + PAGE)}
                    />
                  )}
                </>
              )}
            </Card>
          </>
        </Columns>
      )}
    </Screen>
  );
}

function CheckInForm({ todayEntry }: { todayEntry: MoodEntry | null }) {
  const { saveToday, entries, dateKey } = useMood();
  const { profile } = useSession();
  const [score, setScore] = useState<MoodScore | null>(todayEntry?.moodScore ?? null);
  const [note, setNote] = useState(todayEntry?.note ?? '');
  const [energy, setEnergy] = useState<Level | null>(todayEntry?.energy ?? null);
  const [sleep, setSleep] = useState<Level | null>(todayEntry?.sleepQuality ?? null);
  const [stress, setStress] = useState<Level | null>(todayEntry?.stress ?? null);
  const [yesterdaySteps, setYesterdaySteps] = useState<YesterdaySteps | null>(todayEntry?.yesterdaySteps ?? null);
  const [answer, setAnswer] = useState(todayEntry?.reflectionAnswer ?? '');
  const [yesterdayFocus, setYesterdayFocus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const yesterdayKey = useMemo(() => {
    const [y, m, d] = dateKey.split('-').map(Number);
    return toLocalDateKey(new Date(y, m - 1, d - 1));
  }, [dateKey]);
  const yesterdayEntry = entries.find((e) => e.entryDate === yesterdayKey) ?? null;
  // Keep the question the user answered, even if their profile changed since.
  const question = useMemo(
    () => todayEntry?.reflectionQuestion ?? (profile ? dailyQuestion(profile, dateKey, yesterdayEntry) : null),
    [todayEntry?.reflectionQuestion, profile, dateKey, yesterdayEntry],
  );

  // Only ask about yesterday's steps when there really were some.
  useEffect(() => {
    let cancelled = false;
    fetchDay(yesterdayKey)
      .then((items) => {
        if (cancelled || items.length === 0) return;
        const open = items.find((i) => !i.completed) ?? items[0];
        setYesterdayFocus(open.text);
      })
      .catch(() => undefined); // optional question: simply not shown when offline
    return () => {
      cancelled = true;
    };
  }, [yesterdayKey]);

  const clearSaved = () => setSavedMessage(null);
  const unchanged =
    !!todayEntry &&
    todayEntry.moodScore === score &&
    (todayEntry.note ?? '') === note.trim() &&
    todayEntry.energy === energy &&
    todayEntry.sleepQuality === sleep &&
    todayEntry.stress === stress &&
    todayEntry.yesterdaySteps === yesterdaySteps &&
    (todayEntry.reflectionAnswer ?? '') === answer.trim();

  async function save() {
    if (!score) return;
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveToday(score, note, {
        energy,
        sleepQuality: sleep,
        stress,
        yesterdaySteps: yesterdayFocus || todayEntry?.yesterdaySteps ? yesterdaySteps : null,
        reflectionQuestion: question,
        reflectionAnswer: answer,
      });
      // Only shown after the server confirms the save.
      setSavedMessage(todayEntry ? 'Check-in updated.' : 'Check-in saved. Thank you for taking a moment.');
    } catch (e) {
      // The draft stays on screen so nothing is lost; the user can simply try again.
      setError(e instanceof Error ? e.message : 'Your check-in was not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={{ marginTop: spacing.xl }}>
      <MoodPicker
        value={score}
        onChange={(s) => {
          setScore(s);
          clearSaved();
        }}
        disabled={saving}
      />
      {score && (
        <View style={styles.noteBlock}>
          <AppText variant="caption" color={colors.textMuted}>
            A few more, if you like. Skip any of them.
          </AppText>
          <ChoiceChips
            label="Energy"
            options={ENERGY_OPTIONS}
            value={energy}
            onChange={(v) => {
              setEnergy(v);
              clearSaved();
            }}
            disabled={saving}
          />
          <ChoiceChips
            label="Last night's sleep"
            options={SLEEP_OPTIONS}
            value={sleep}
            onChange={(v) => {
              setSleep(v);
              clearSaved();
            }}
            disabled={saving}
          />
          <ChoiceChips
            label="Stress"
            options={STRESS_OPTIONS}
            value={stress}
            onChange={(v) => {
              setStress(v);
              clearSaved();
            }}
            disabled={saving}
          />
          {(yesterdayFocus || todayEntry?.yesterdaySteps) && (
            <ChoiceChips
              label={
                yesterdayFocus
                  ? `Did you get to yesterday's step? “${yesterdayFocus}”`
                  : "Did you get to yesterday's step?"
              }
              options={YESTERDAY_OPTIONS}
              value={yesterdaySteps}
              onChange={(v) => {
                setYesterdaySteps(v);
                clearSaved();
              }}
              disabled={saving}
            />
          )}
          {question && (
            <TextField
              label={question}
              value={answer}
              onChangeText={(t) => {
                setAnswer(t);
                clearSaved();
              }}
              multiline
              maxLength={500}
              placeholder="Only if you feel like it…"
              editable={!saving}
            />
          )}
          <TextField
            label="Anything else you'd like to note? (optional)"
            value={note}
            onChangeText={(t) => {
              setNote(t);
              clearSaved();
            }}
            multiline
            maxLength={config.maxJournalLength}
            placeholder="A few words about your day…"
            helper={`${note.length}/${config.maxJournalLength} · Only you can see your notes and answers.`}
            editable={!saving}
          />
          <PrimaryButton
            title={todayEntry ? 'Update check-in' : 'Save check-in'}
            onPress={save}
            loading={saving}
            disabled={unchanged}
          />
          {error && <ErrorState message={error} />}
          {savedMessage && (
            <View style={styles.saved} accessibilityRole="alert">
              <Icon name="checkmark-circle" size={20} color={colors.success} />
              <AppText color={colors.ink} style={{ flex: 1 }}>
                {savedMessage}
              </AppText>
            </View>
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  noteBlock: { marginTop: spacing.xl, gap: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.skySoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
});
