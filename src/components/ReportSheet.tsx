import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { OptionRow } from '@/components/OptionRow';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { colors, PHONE_WIDTH, radius, spacing } from '@/constants/theme';
import { reportMessage, type ReportReason } from '@/services/chat';

const REASONS: { value: ReportReason; label: string; description: string }[] = [
  { value: 'harmful', label: 'Harmful or unsafe', description: 'Upsetting, dangerous, or bad advice' },
  { value: 'unhelpful', label: 'Not helpful', description: "Didn't listen, felt cold or off-topic" },
  { value: 'inaccurate', label: 'Wrong or misleading', description: 'Said something untrue' },
  { value: 'other', label: 'Something else', description: 'Tell us below' },
];

/** Bottom sheet to report an AI reply. Saved privately for the app owner to review. */
export function ReportSheet({
  messageId,
  onClose,
  onGetHelp,
}: {
  messageId: string | null;
  onClose: () => void;
  onGetHelp: () => void;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function close() {
    setReason(null);
    setNote('');
    setError(null);
    setSent(false);
    onClose();
  }

  async function submit() {
    if (!messageId || !reason) return;
    setSending(true);
    setError(null);
    try {
      await reportMessage(messageId, reason, note);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your report was not sent. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={!!messageId} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close" accessibilityRole="button" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {sent ? (
            <View style={styles.done} accessibilityRole="alert">
              <Icon name="checkmark-circle" size={40} color={colors.success} />
              <AppText variant="heading" center>
                Thank you for telling us
              </AppText>
              <AppText color={colors.textMuted} center>
                Your report was saved privately and will be reviewed. It helps make NaVi safer.
              </AppText>
              <PrimaryButton title="Done" onPress={close} style={{ alignSelf: 'stretch', marginTop: spacing.md }} />
            </View>
          ) : (
            <>
              <AppText variant="heading">Report this reply</AppText>
              <AppText color={colors.textMuted}>
                What was wrong with it? The reply and your answer are saved privately for review.
              </AppText>
              <View style={styles.options} accessibilityRole="radiogroup">
                {REASONS.map((r) => (
                  <OptionRow
                    key={r.value}
                    label={r.label}
                    description={r.description}
                    selected={reason === r.value}
                    onPress={() => setReason(r.value)}
                  />
                ))}
              </View>
              <TextField
                label="Anything else? (optional)"
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={500}
                placeholder="What should it have said instead?"
              />
              {error && <ErrorState message={error} />}
              <PrimaryButton title="Send report" onPress={submit} loading={sending} disabled={!reason} />
              <PrimaryButton title="Cancel" variant="ghost" onPress={close} />
              <Pressable onPress={onGetHelp} accessibilityRole="button" style={styles.help}>
                <Icon name="medkit-outline" size={16} color={colors.danger} />
                <AppText variant="caption" color={colors.danger}>
                  Struggling right now? Get help now
                </AppText>
              </Pressable>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,31,75,0.35)' },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '88%',
    marginTop: 'auto',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? PHONE_WIDTH : undefined,
    alignSelf: 'center',
  },
  content: { padding: spacing.xl, gap: spacing.md },
  options: { gap: spacing.sm },
  help: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.sm },
  done: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
});
