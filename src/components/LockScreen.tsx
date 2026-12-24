import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, spacing } from '@/constants/theme';
import { useAppLock } from '@/providers/AppLockProvider';
import { useSession } from '@/providers/SessionProvider';

/** Covers the whole app while it is locked. Nothing behind it is visible or reachable. */
export function LockScreen() {
  const { unlock } = useAppLock();
  const { signOut } = useSession();

  // Ask straight away when the lock appears.
  useEffect(() => {
    void unlock();
  }, [unlock]);

  return (
    <View style={styles.cover} accessibilityViewIsModal>
      <Logo size={72} />
      <AppText variant="heading" center style={{ marginTop: spacing.lg }}>
        NaVi is locked
      </AppText>
      <AppText color={colors.textMuted} center>
        Use your fingerprint or phone PIN to open it.
      </AppText>
      <View style={styles.actions}>
        <PrimaryButton title="Unlock" icon="lock-open-outline" onPress={() => void unlock()} />
        <PrimaryButton title="Log out instead" variant="ghost" onPress={signOut} />
        <AppText variant="caption" color={colors.textMuted} center>
          Logging out permanently deletes your chats since you last logged in.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xl },
});
