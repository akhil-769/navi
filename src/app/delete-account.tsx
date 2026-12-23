import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';

const WHAT_IS_DELETED = [
  'Your account and login',
  'Your profile details',
  'All mood check-ins and notes',
  'All daily activities and progress',
  'All conversations with NaVi',
  'Everything your companion remembers',
  'Your jokes of the day and weekly reflections',
  'Your saved mood check-ins, and your voice settings on this phone',
  'Your reminder settings, and reminders on this phone',
];

/** Permanent account deletion, done on the server. Requires typing DELETE to confirm. */
export default function DeleteAccount() {
  const { user, deleteAccount } = useSession();
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = confirmText.trim().toUpperCase() === 'DELETE';

  async function onDelete() {
    if (!confirmed) return;
    setDeleting(true);
    setError(null);
    try {
      // On success the session ends and the app returns to the Welcome screen.
      await deleteAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your account could not be deleted. Please try again.');
      setDeleting(false);
    }
  }

  return (
    <Screen keyboard edges={['bottom']}>
      <AppText variant="heading">This permanently deletes your NaVi account</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        {user?.email}
      </AppText>

      <Card style={{ marginTop: spacing.xl, gap: spacing.sm }}>
        {WHAT_IS_DELETED.map((item) => (
          <View key={item} style={styles.row}>
            <Icon name="close-circle-outline" size={18} color={colors.danger} />
            <AppText style={{ flex: 1 }}>{item}</AppText>
          </View>
        ))}
        <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
          This cannot be undone. Your data is removed from our database, not just hidden.
        </AppText>
      </Card>

      <View style={styles.form}>
        <TextField
          label="Type DELETE to confirm"
          value={confirmText}
          onChangeText={setConfirmText}
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!deleting}
        />
        {error && <ErrorState message={error} />}
        <PrimaryButton
          title="Permanently delete my account"
          variant="danger"
          icon="trash-outline"
          onPress={onDelete}
          disabled={!confirmed}
          loading={deleting}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  form: { gap: spacing.md, marginTop: spacing.xl },
});
