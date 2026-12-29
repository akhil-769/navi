import { Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ArtPanel } from '@/components/ArtPanel';
import { PhoneFrame } from '@/components/PhoneFrame';
import { PrimaryButton } from '@/components/PrimaryButton';
import { NewPassword } from '@/components/NewPassword';
import { Screen } from '@/components/Screen';
import { LockScreen } from '@/components/LockScreen';
import { SetupRequired } from '@/components/SetupRequired';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { colors, spacing, typography } from '@/constants/theme';
import { useWide } from '@/hooks/useAppWidth';
import { useAppFonts } from '@/hooks/useAppFonts';
import { AppLockProvider, useAppLock } from '@/providers/AppLockProvider';
import { SessionProvider, useSession } from '@/providers/SessionProvider';

export default function RootLayout() {
  const ready = useAppFonts();
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <PhoneFrame>
          <RootNavigator />
        </PhoneFrame>
      </SessionProvider>
    </SafeAreaProvider>
  );
}

/**
 * Route guards:
 *  - signed out              → welcome, sign-in, sign-up
 *  - signed in, no profile   → onboarding
 *  - signed in, onboarded    → main tabs
 * Privacy, About and Crisis Support are always reachable.
 */
function RootNavigator() {
  const { status, configMissing, user, profile, loadError, reload, signOut, choosingPassword } = useSession();

  if (configMissing) return <SetupRequired />;
  if (status === 'loading') return <LoadingState fullscreen />;
  if (status === 'error') {
    return (
      <Screen edges={['top', 'bottom']} contentStyle={{ justifyContent: 'center', gap: spacing.md }}>
        <ErrorState message={loadError ?? 'Something went wrong.'} onRetry={reload} />
        <PrimaryButton title="Log out" variant="ghost" onPress={signOut} />
      </Screen>
    );
  }

  if (user && choosingPassword) return <NewPassword />;

  const signedIn = !!user;
  const onboarded = !!profile?.onboardingCompleted;

  return (
    <AppLockProvider active={signedIn && onboarded}>
      <AppStack signedIn={signedIn} onboarded={onboarded} />
      <LockGate />
    </AppLockProvider>
  );
}

/** Covers the app with the lock screen while the privacy lock is engaged. */
function LockGate() {
  const { locked } = useAppLock();
  return locked ? <LockScreen /> : null;
}

function AppStack({ signedIn, onboarded }: { signedIn: boolean; onboarded: boolean }) {
  const wide = useWide();
  const segments = useSegments();
  // On laptops the forms before the app opens have the two hands beside them.
  const besideArt = wide && ['sign-in', 'sign-up', 'forgot-password', 'onboarding'].includes(segments[0] ?? '');
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {besideArt && <ArtPanel />}
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.ink,
            headerTitleStyle: { ...typography.heading } as { fontFamily?: string; fontSize?: number },
            headerShadowVisible: false,
            // Read out as "Back" instead of the page's file name.
            headerBackTitle: 'Back',
            headerBackButtonDisplayMode: 'minimal',
          }}>
          <Stack.Protected guard={!signedIn} redirectTo={onboarded ? '(tabs)' : 'onboarding'}>
            <Stack.Screen name="index" />
            <Stack.Screen name="sign-in" options={{ headerShown: true, title: '' }} />
            <Stack.Screen name="sign-up" options={{ headerShown: true, title: '' }} />
            <Stack.Screen name="forgot-password" options={{ headerShown: true, title: '' }} />
          </Stack.Protected>

          <Stack.Protected guard={signedIn && !onboarded} redirectTo={signedIn ? '(tabs)' : 'index'}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>

          <Stack.Protected guard={signedIn && onboarded} redirectTo={signedIn ? 'onboarding' : 'index'}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="conversations" options={{ headerShown: true, title: 'Conversations' }} />
            <Stack.Screen name="edit-profile" options={{ headerShown: true, title: 'Edit profile' }} />
            <Stack.Screen name="reminders" options={{ headerShown: true, title: 'Reminders' }} />
            <Stack.Screen name="delete-account" options={{ headerShown: true, title: 'Delete account' }} />
            <Stack.Screen name="app-lock" options={{ headerShown: true, title: 'Privacy lock' }} />
            <Stack.Screen name="memories" options={{ headerShown: true, title: 'Memories' }} />
            <Stack.Screen name="memory-lane" options={{ headerShown: true, title: 'Memory Lane' }} />
            <Stack.Screen name="voice" options={{ headerShown: true, title: 'Talk out loud' }} />
            <Stack.Screen name="games" options={{ headerShown: true, title: 'Calm toys' }} />
            <Stack.Screen name="voice-checkins" options={{ headerShown: true, title: 'Voice check-ins' }} />
          </Stack.Protected>

          <Stack.Screen name="privacy" options={{ headerShown: true, title: 'Privacy' }} />
          <Stack.Screen name="about" options={{ headerShown: true, title: 'About NaVi' }} />
          <Stack.Screen name="crisis-support" options={{ headerShown: true, title: 'Get help now' }} />
        </Stack>
      </View>
    </View>
  );
}
