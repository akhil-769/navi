import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { PasswordField } from '@/components/PasswordField';
import { colors, spacing } from '@/constants/theme';
import { validateNewPassword } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';

/** Opened by the link in a "reset your password" email. */
export function NewPassword() {
  const { user, setNewPassword, skipNewPassword } = useSession();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const p = validateNewPassword(password, user?.email);
    setProblem(p);
    if (p) return;
    setSaving(true);
    setError(null);
    try {
      await setNewPassword(password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      setSaving(false);
    }
  }

  return (
    <Screen keyboard edges={['top', 'bottom']} contentStyle={{ gap: spacing.lg }}>
      <View style={{ alignItems: 'center' }}>
        <Logo size={72} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">Choose a new password</AppText>
        <AppText color={colors.textMuted}>For {user?.email}. You&apos;ll stay logged in here.</AppText>
      </View>
      <PasswordField label="New password" isNew value={password} onChangeText={setPassword} error={problem} onSubmitEditing={() => void save()} />
      {error && <ErrorState message={error} />}
      <PrimaryButton title="Save new password" onPress={() => void save()} loading={saving} />
      <PrimaryButton title="Keep my old password" variant="ghost" onPress={skipNewPassword} />
    </Screen>
  );
}
