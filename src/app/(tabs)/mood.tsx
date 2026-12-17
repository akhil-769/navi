import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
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
import { useMood } from '@/providers/MoodProvider';
import type { MoodEntry, MoodScore } from '@/types';

const PAGE = 10;

/** Mood tracker: one check-in per day (updatable), weekly Happy Meter and history. */
export default function Mood() {
  const { status, error, entries, todayEntry, summary, dateKey, refresh } = useMood();
  const [shown, setShown] = useState(PAGE);

  return (
    <Screen keyboard gradient="calm">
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
        <>
          {/* Starts from today's saved values; re-mounts (empty) when a new day begins. */}
          <CheckInForm key={dateKey} todayEntry={todayEntry} />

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
      )}
    </Screen>
  );
}

function CheckInForm({ todayEntry }: { todayEntry: MoodEntry | null }) {
  const { saveToday } = useMood();
  const [score, setScore] = useState<MoodScore | null>(todayEntry?.moodScore ?? null);
  const [note, setNote] = useState(todayEntry?.note ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const unchanged = !!todayEntry && todayEntry.moodScore === score && (todayEntry.note ?? '') === note.trim();

  async function save() {
    if (!score) return;
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveToday(score, note);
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
          setSavedMessage(null);
        }}
        disabled={saving}
      />
      {score && (
        <View style={styles.noteBlock}>
          <TextField
            label="Anything you'd like to note? (optional)"
            value={note}
            onChangeText={(t) => {
              setNote(t);
              setSavedMessage(null);
            }}
            multiline
            maxLength={config.maxJournalLength}
            placeholder="A few words about your day…"
            helper={`${note.length}/${config.maxJournalLength} · Only you can see your notes.`}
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
              <AppText color={colors.forest} style={{ flex: 1 }}>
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
    backgroundColor: colors.sageSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
});
