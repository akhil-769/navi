import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ErrorState } from '@/components/StateViews';
import { colors, spacing } from '@/constants/theme';
import { inboxFor } from '@/lib/authLink';
import { useSession } from '@/providers/SessionProvider';

/** Supabase accepts one email a minute per person. */
const WAIT = 60;

/** Shown while an email still has to be confirmed: open the inbox, get another link, or carry on. */
export function CheckEmail({ email, password, justSent, onBack }: { email: string; password: string; justSent: boolean; onBack: () => void }) {
  const { signIn, resendConfirmation } = useSession();
  const [wait, setWait] = useState(justSent ? WAIT : 0);
  const [busy, setBusy] = useState<'login' | 'resend' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(justSent);
  const inbox = inboxFor(email);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function run(what: 'login' | 'resend', action: () => Promise<void>) {
    setBusy(what);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Logo size={72} />
      </View>
      <View style={{ gap: spacing.xs }} accessibilityLiveRegion="polite">
        <AppText variant="title">{sent ? 'Check your email' : 'Confirm your email first'}</AppText>
        <AppText color={colors.textMuted}>
          {sent
            ? `We sent a link to ${email}. Tap it and you're in. If there is more than one email, use the newest.`
            : `${email} has a NaVi account, but it isn't confirmed yet. Tap the link in the email we sent, or get a new one.`}
        </AppText>
        <AppText color={colors.textMuted}>Can&apos;t see it? Look in Spam or Promotions.</AppText>
      </View>
      {error && <ErrorState message={error} />}
      {inbox && <PrimaryButton title={`Open ${inbox.name}`} icon="mail-outline" onPress={() => void Linking.openURL(inbox.url)} />}
      <PrimaryButton
        title="I tapped the link, log me in"
        variant={inbox ? 'secondary' : 'primary'}
        loading={busy === 'login'}
        disabled={busy !== null}
        onPress={() =>
          void run('login', async () => {
            if ((await signIn(email, password)).needsEmailConfirmation) {
              throw new Error("Your email isn't confirmed yet. Tap the link in the newest email from NaVi, then try again.");
            }
          })
        }
      />
      <PrimaryButton
        title={wait > 0 ? `Send again in ${wait} s` : sent ? 'Send it again' : 'Send a new link'}
        variant="secondary"
        loading={busy === 'resend'}
        disabled={busy !== null || wait > 0}
        onPress={() =>
          void run('resend', async () => {
            await resendConfirmation(email);
            setSent(true);
            setWait(WAIT);
          })
        }
      />
      <PrimaryButton title="Use a different email" variant="ghost" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  logo: { alignItems: 'center' },
});
