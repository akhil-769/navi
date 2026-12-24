import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { ListeningRings } from '@/components/ListeningRings';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { config } from '@/constants/config';
import { colors, gradients, MAX_CONTENT, radius, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';

/** Welcome in the phone app (the website has Welcome.web.tsx): NaVi listening at dusk, with the way in on a light sheet below. */
export function Welcome() {
  const router = useRouter();
  // On short phones the mark shrinks so the way in stays on screen.
  const short = useWindowDimensions().height < 720;
  const [mark, rings, gap] = short ? [72, 2, 14] : [132, 4, 22];
  const { notice, clearNotice } = useSession();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient colors={gradients.dusk} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.flex} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      {notice && (
        <View style={styles.notice} accessibilityRole="alert">
          <Icon name="checkmark-circle" size={20} color={colors.success} />
          <AppText style={{ flex: 1 }}>{notice}</AppText>
          <Pressable onPress={clearNotice} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      )}
      <View style={[styles.hero, { paddingTop: rings * gap + spacing.lg, paddingBottom: spacing.lg }]}>
        <ListeningRings size={mark} rings={rings} gap={gap} color={colors.white} strength={0.45}>
          <Logo size={short ? 50 : 92} showWordmark={false} />
        </ListeningRings>
        <AppText variant="display" color={colors.white} center style={[styles.name, { marginTop: rings * gap + spacing.sm }, short && styles.nameShort]}>
          NaVi
        </AppText>
        <AppText variant="heading" color={colors.blueLight} center>
          {config.tagline}
        </AppText>
        <AppText color={colors.white} center style={styles.description}>
          A calm companion to talk things through, notice how you feel, and build small, kind daily
          habits.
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
  root: { flex: 1, backgroundColor: gradients.dusk[0], overflow: 'hidden' },
  flex: { flex: 1 },
  page: { flexGrow: 1 },
  hero: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
  },
  name: { fontSize: 56, lineHeight: 66 },
  nameShort: { fontSize: 40, lineHeight: 48 },
  description: { maxWidth: 330, marginTop: spacing.md },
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
