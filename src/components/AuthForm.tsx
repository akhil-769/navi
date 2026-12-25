import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ErrorState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { colors, radius, spacing } from '@/constants/theme';
import { validateEmail, validateNewPassword, validatePassword } from '@/lib/validation';

type Props = {
  title: string;
  subtitle: string;
  submitLabel: string;
  /** May return a success message to show instead of navigating (e.g. "check your email"). */
  onSubmit: (email: string, password: string) => Promise<string | void>;
  footer?: React.ReactNode;
  passwordAutoComplete?: 'password' | 'new-password';
};

/** Shared email + password form for sign-in and sign-up. */
export function AuthForm({
  title,
  subtitle,
  submitLabel,
  onSubmit,
  footer,
  passwordAutoComplete = 'password',
}: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const isNew = passwordAutoComplete === 'new-password';
    const next = {
      email: validateEmail(email),
      password: isNew ? validateNewPassword(password, email) : validatePassword(password),
    };
    setErrors(next);
    if (next.email || next.password) return;

    setLoading(true);
    setSubmitError(null);
    setInfo(null);
    try {
      const message = await onSubmit(email.trim(), password);
      if (message) setInfo(message);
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

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
        error={errors.email}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={passwordAutoComplete}
        textContentType={passwordAutoComplete === 'new-password' ? 'newPassword' : 'password'}
        placeholder="At least 8 characters"
        error={errors.password}
        onSubmitEditing={handleSubmit}
      />

      {submitError && <ErrorState message={submitError} />}
      {info && (
        <View style={styles.info} accessibilityRole="alert">
          <AppText color={colors.ink}>{info}</AppText>
        </View>
      )}

      <PrimaryButton title={submitLabel} onPress={handleSubmit} loading={loading} />
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  logo: { alignItems: 'center', marginBottom: spacing.sm },
  info: { backgroundColor: colors.skySoft, borderRadius: radius.md, padding: spacing.lg },
});
