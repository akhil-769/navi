import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { CHECKIN_OPTIONS } from '@/components/MoodCheckIn';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { colors, spacing } from '@/constants/theme';
import { clearVoiceState, readVoiceState } from '@/lib/voiceBaseline';
import { MIN_BASELINE_SAMPLES } from '@/lib/voiceCues';
import { useSession } from '@/providers/SessionProvider';
import { deleteAllCheckIns, deleteCheckIn, listCheckIns, type SavedCheckIn } from '@/services/checkins';

/**
 * Voice check-ins (Phase 14): the person's consent, what NaVi does and does not do, their on-phone
 * voice baseline, and the check-ins they chose to save, which they can delete at any time.
 */
export default function VoiceCheckIns() {
  const { user, profile, setChatPrefs } = useSession();
  const companion = profile?.companionName || 'NaVi';
  const enabled = profile?.chatPrefs.voiceCues === true;
  const [items, setItems] = useState<SavedCheckIn[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [samples, setSamples] = useState(0);
  const [confirmAll, setConfirmAll] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setItems(await listCheckIns());
    } catch {
      setLoadError('Your check-ins could not be loaded. Please try again.');
    }
    if (user) setSamples((await readVoiceState(user.id)).samples.length);
  }, [user]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'That did not work. Please try again.');
    }
  }

  const toggle = (on: boolean) =>
    run(async () => {
      await setChatPrefs({ voiceCues: on });
      // Switching off forgets the voice baseline on this phone straight away.
      if (!on && user) {
        await clearVoiceState(user.id);
        setSamples(0);
      }
    });

  const resetBaseline = () =>
    run(async () => {
      if (!user) return;
      await clearVoiceState(user.id);
      setSamples(0);
    });

  return (
    <Screen edges={['bottom']}>
      <AppText color={colors.textMuted}>
        When you talk to {companion} out loud or use voice typing, it can notice simple things about how you
        speak compared with your usual: speed, volume, pauses and rhythm. If something seems clearly different,
        it may gently ask if you want to do a quick mood check-in. You decide how you feel, always.
      </AppText>

      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.row}>
          <View style={{ flex: 1, paddingRight: spacing.md }}>
            <AppText variant="bodyStrong">Voice check-in suggestions</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {enabled ? 'On: at most one gentle question a day.' : 'Off: nothing about your voice is measured.'}
            </AppText>
          </View>
          <Switch
            value={enabled}
            onValueChange={(v) => void toggle(v)}
            trackColor={{ true: colors.sage, false: colors.border }}
            thumbColor={colors.white}
            accessibilityLabel="Voice check-in suggestions"
          />
        </View>
      </Card>

      <Card tone="cream" style={{ marginTop: spacing.md, gap: spacing.xs }}>
        <AppText variant="caption" color={colors.textMuted}>
          🔒 No audio is recorded or kept. Only a few numbers (like words per minute) are worked out while you
          speak, and your usual numbers stay on this phone.
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          🙅 {companion} can&apos;t tell how you feel from your voice and never claims to. It only asks. It never
          diagnoses anything, never saves a mood you didn&apos;t choose, and never shares your check-ins.
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          📈 It learns your usual from at least {MIN_BASELINE_SAMPLES} things you say before it compares anything.
          {enabled ? ` So far: ${samples}.` : ''}
        </AppText>
      </Card>
      {enabled && samples > 0 && (
        <PrimaryButton
          title="Forget my usual voice numbers"
          variant="secondary"
          compact
          onPress={() => void resetBaseline()}
          style={{ marginTop: spacing.sm }}
        />
      )}

      {actionError && (
        <View style={{ marginTop: spacing.md }}>
          <ErrorState message={actionError} />
        </View>
      )}

      <SectionHeader title="Saved check-ins" />
      <AppText variant="caption" color={colors.textMuted} style={{ marginBottom: spacing.sm }}>
        Only the check-ins you chose to save appear here.
      </AppText>
      {loadError ? (
        <ErrorState message={loadError} onRetry={() => void load()} />
      ) : items === null ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing saved" message="When you check in, you can choose to save it here." />
      ) : (
        <>
          {items.map((c) => {
            const o = CHECKIN_OPTIONS.find((x) => x.value === c.mood);
            return (
              <Card key={c.id} style={{ marginBottom: spacing.sm }}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong">
                      {o?.emoji} {o?.label}
                    </AppText>
                    {c.note && <AppText color={colors.textMuted}>{c.note}</AppText>}
                    <AppText variant="caption" color={colors.textFaint}>
                      {new Date(c.createdAt).toLocaleString()}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() =>
                      void run(async () => {
                        await deleteCheckIn(c.id);
                        setItems((cur) => (cur ?? []).filter((x) => x.id !== c.id));
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Delete check-in: ${o?.label}`}
                    hitSlop={8}>
                    <AppText variant="label" color={colors.danger}>
                      Delete
                    </AppText>
                  </Pressable>
                </View>
              </Card>
            );
          })}
          {confirmAll ? (
            <Card tone="cream" style={{ gap: spacing.sm }}>
              <AppText>Delete all saved check-ins? This can&apos;t be undone.</AppText>
              <PrimaryButton
                title="Delete all"
                variant="danger"
                onPress={() =>
                  void run(async () => {
                    await deleteAllCheckIns();
                    setItems([]);
                    setConfirmAll(false);
                  })
                }
              />
              <PrimaryButton title="Keep them" variant="ghost" onPress={() => setConfirmAll(false)} />
            </Card>
          ) : (
            <PrimaryButton title="Delete all check-ins" variant="ghost" onPress={() => setConfirmAll(true)} />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
