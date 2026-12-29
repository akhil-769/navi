import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/constants/theme';
import { inboxFor } from '@/lib/authLink';
import { validateEmail } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';

export default function ForgotPassword() {
  const { sendPasswordReset } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const inbox = sentTo ? inboxFor(sentTo) : null;

  async function send() {
    const p = validateEmail(email);
    setProblem(p);
    if (p) return;
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email.trim());
      setSentTo(email.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen keyboard edges={['bottom']} contentStyle={{ gap: spacing.lg }}>
      <View style={{ alignItems: 'center' }}>
        <Logo size={72} />
      </View>
      <View style={{ gap: spacing.xs }} accessibilityLiveRegion="polite">
        <AppText variant="title">{sentTo ? 'Check your email' : 'Reset your password'}</AppText>
        <AppText color={colors.textMuted}>
          {sentTo
            ? `If ${sentTo} has a NaVi account, a link is on its way. Tap it to choose a new password. Look in Spam too.`
            : "Enter your email and we'll send you a link to choose a new one."}
        </AppText>
      </View>
      {!sentTo && (
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="you@example.com"
          error={problem}
          onSubmitEditing={() => void send()}
        />
      )}
      {error && <ErrorState message={error} />}
      {!sentTo && <PrimaryButton title="Send reset link" onPress={() => void send()} loading={busy} />}
      {inbox && <PrimaryButton title={`Open ${inbox.name}`} icon="mail-outline" onPress={() => void Linking.openURL(inbox.url)} />}
      <PrimaryButton title="Back to log in" variant="ghost" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}
