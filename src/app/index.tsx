import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { config } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';

/** Welcome screen. */
export default function Welcome() {
  const router = useRouter();

  return (
    <Screen gradient="hero" edges={['top', 'bottom']}>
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
});
