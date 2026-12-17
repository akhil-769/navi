import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing } from '@/constants/theme';

/**
 * Shown when the app has no Supabase settings, instead of crashing or faking data.
 * End users never see this: it only appears for a developer who has not set up .env yet.
 */
export function SetupRequired() {
  return (
    <Screen gradient="calm" edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Logo size={56} />
      </View>
      <AppText variant="title">Almost there</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.sm }}>
        NaVi needs to be connected to its Supabase project before you can sign in.
      </AppText>
      <Card style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <AppText variant="bodyStrong">Developer setup</AppText>
        <AppText>1. Copy the file .env.example to a new file called .env</AppText>
        <AppText>2. Fill in your Supabase project URL and publishable key</AppText>
        <AppText>3. Restart the app with: npx expo start --clear</AppText>
        <View style={styles.code}>
          <AppText variant="caption" color={colors.forest}>
            EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co{'\n'}
            EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
          </AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted}>
          See README.md for the full step-by-step guide.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'flex-start', marginTop: spacing.xl, marginBottom: spacing.xl },
  code: { backgroundColor: colors.sageSoft, borderRadius: radius.sm, padding: spacing.md },
});
