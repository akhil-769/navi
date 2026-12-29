import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PasswordField } from '@/components/PasswordField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { suggestEmail, validateEmail, validateNewPassword, validatePassword } from '@/lib/validation';

type Props = {
  title: string;
  subtitle: string;
  submitLabel: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  onForgot: (email: string) => void;
  footer?: React.ReactNode;
  /** Creating an account: the password is checked for strength. */
  isNew?: boolean;
};

/** Shared email + password form for sign-in and sign-up. */
export function AuthForm({ title, subtitle, submitLabel, onSubmit, onForgot, footer, isNew = false }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const suggestion = suggestEmail(email);

  async function handleSubmit() {
    const next = {
      email: validateEmail(email),
      password: isNew ? validateNewPassword(password, email) : validatePassword(password),
    };
    setErrors(next);
    if (next.email || next.password) return;

    setLoading(true);
    setSubmitError(null);
    try {
      await onSubmit(email.trim(), password);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Logo size={72} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">{title}</AppText>
        <AppText color={colors.textMuted}>{subtitle}</AppText>
      </View>

      <View>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="you@example.com"
          error={errors.email}
        />
        {suggestion && (
          <Pressable onPress={() => setEmail(suggestion)} accessibilityRole="button" style={styles.link}>
            <AppText variant="label" color={colors.royal}>
              Did you mean {suggestion}?
            </AppText>
          </Pressable>
        )}
      </View>
      <PasswordField isNew={isNew} value={password} onChangeText={setPassword} error={errors.password} onSubmitEditing={() => void handleSubmit()} />

      {submitError && <ErrorState message={submitError} />}

      <PrimaryButton title={submitLabel} onPress={() => void handleSubmit()} loading={loading} />
      {(!isNew || submitError) && (
        <Pressable onPress={() => onForgot(email.trim())} accessibilityRole="button" style={[styles.link, { alignSelf: 'center' }]}>
          <AppText variant="label" color={colors.royal}>
            Forgot password?
          </AppText>
        </Pressable>
      )}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  logo: { alignItems: 'center', marginBottom: spacing.sm },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center' },
});
