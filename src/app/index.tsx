import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { config } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';

/** Welcome screen. */
export default function Welcome() {
  const router = useRouter();
  const { notice, clearNotice } = useSession();

  return (
    <Screen gradient="hero" edges={['top', 'bottom']}>
      {notice && (
        <View style={styles.notice} accessibilityRole="alert">
          <Icon name="checkmark-circle" size={20} color={colors.success} />
          <AppText style={{ flex: 1 }}>{notice}</AppText>
          <Pressable onPress={clearNotice} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      )}
      <View style={styles.hero}>
        <Logo size={96} />
        <AppText variant="heading" color={colors.textMuted} center style={{ marginTop: spacing.xs }}>
          {config.tagline}
        </AppText>
        <AppText color={colors.textMuted} center style={styles.description}>
          A calm companion to talk things through, notice how you feel, and build small, kind daily
          habits.
        </AppText>
      </View>

      <View style={styles.actions}>
        <PrimaryButton title="Get Started" onPress={() => router.push('/sign-up')} />
        <PrimaryButton
          title="I already have an account"
          variant="secondary"
          onPress={() => router.push('/sign-in')}
        />
        <AppText variant="caption" color={colors.textMuted} center>
          For adults aged {config.minimumAge}+. NaVi is a supportive companion, not a medical service.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingTop: spacing.xxxl },
  description: { maxWidth: 320, marginTop: spacing.md },
  actions: { gap: spacing.md, paddingBottom: spacing.lg },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
});
