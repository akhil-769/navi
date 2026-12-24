import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { config } from '@/constants/config';
import { colors, MAX_CONTENT, radius, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';

import hands from '../../assets/brand/hands.webp';

/** Welcome in the phone app (the website has Welcome.web.tsx): the logo above two hands about to touch, with the way in on a light sheet below. */
export function Welcome() {
  const router = useRouter();
  const short = useWindowDimensions().height < 720;
  const { notice, clearNotice } = useSession();

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.flex} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      {notice && (
        <View style={styles.notice} accessibilityRole="alert">
          <Icon name="information-circle-outline" size={20} color={colors.royal} />
          <AppText style={{ flex: 1 }}>{notice}</AppText>
          <Pressable onPress={clearNotice} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      )}
      <View style={[styles.hero, short && styles.heroShort]}>
        <Image source={hands} style={styles.hands} resizeMode="cover" accessible={false} />
        <Logo size={short ? 84 : 116} />
        <AppText variant="heading" color={colors.royal} center>
          {config.tagline}
        </AppText>
        <AppText center style={styles.description}>
          A calm companion to talk things through, notice how you feel, and build small, kind daily habits.
        </AppText>
      </View>

      <SafeAreaView edges={['bottom']} style={styles.sheet}>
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
      </SafeAreaView>
      </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.skySoft },
  flex: { flex: 1 },
  page: { flexGrow: 1 },
  hero: { flexGrow: 1, minHeight: 480, alignItems: 'center', paddingTop: spacing.xxl, paddingHorizontal: spacing.xl, gap: spacing.sm },
  heroShort: { minHeight: 340, paddingTop: spacing.lg },
  // Fills the hero and slips under the sheet's rounded corners.
  hands: { position: 'absolute', top: 0, left: 0, right: 0, bottom: -radius.xl, width: '100%', height: 'auto' },
  description: { maxWidth: 320, marginTop: spacing.xs },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  actions: { gap: spacing.md, paddingBottom: spacing.lg, width: '100%', maxWidth: MAX_CONTENT - 200, alignSelf: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    marginHorizontal: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
});
