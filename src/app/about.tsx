import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Disclaimer } from '@/components/Disclaimer';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { config } from '@/constants/config';
import { DISCLAIMER } from '@/constants/content';
import { colors, spacing } from '@/constants/theme';

export default function About() {
  return (
    <Screen edges={['bottom']}>
      <View style={styles.hero}>
        <Logo size={64} />
        <AppText color={colors.textMuted}>{config.tagline}</AppText>
      </View>
      <AppText style={{ marginTop: spacing.xl }}>
        NaVi is a calm companion that listens, encourages self-reflection and helps you build small,
        positive daily habits. It listens more than it speaks, never judges, and respects your privacy.
      </AppText>
      <View style={{ marginTop: spacing.xl }}>
        <Disclaimer text={DISCLAIMER} />
      </View>
      <AppText variant="caption" color={colors.textFaint} center style={{ marginTop: spacing.xl }}>
        Version {Constants.expoConfig?.version ?? '1.0.0'}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
});
