import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Disclaimer } from '@/components/Disclaimer';
import { HappyMeter } from '@/components/HappyMeter';
import { MoodPicker } from '@/components/MoodPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { config } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';
import { weeklySummary } from '@/lib/moodStats';
import type { MoodEntry, MoodScore } from '@/types';

/**
 * Mood tracker.
 * Phase 1: check-in UI, Happy Meter and history layout.
 * Phase 3 saves check-ins to Supabase (one per day) and loads real history.
 */
export default function Mood() {
  const [score, setScore] = useState<MoodScore | null>(null);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const entries: MoodEntry[] = [];
  const summary = weeklySummary(entries);

  function save() {
    setNotice('Saving check-ins is connected in the next milestone. Nothing was saved.');
  }

  return (
    <Screen keyboard gradient="calm">
      <AppText variant="title">How are you feeling?</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        One check-in a day. You can update today&apos;s any time.
      </AppText>

      <Card style={{ marginTop: spacing.xl }}>
        <MoodPicker value={score} onChange={setScore} />
        {score && (
          <View style={styles.noteBlock}>
            <TextField
              label="Anything you'd like to note? (optional)"
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={config.maxJournalLength}
              placeholder="A few words about your day…"
              helper={`${note.length}/${config.maxJournalLength}`}
            />
            <PrimaryButton title="Save check-in" onPress={save} />
            {notice && <Disclaimer text={notice} />}
          </View>
        )}
      </Card>

      <SectionHeader title="This week" />
      <HappyMeter summary={summary} />

      <SectionHeader title="Previous entries" />
      <Card>
        <EmptyState
          icon="journal-outline"
          title="No entries yet"
          message="Your past check-ins and notes will appear here."
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  noteBlock: { marginTop: spacing.xl, gap: spacing.md },
});
