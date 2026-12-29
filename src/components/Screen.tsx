import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, gradients, MAX_CONTENT, MAX_WIDE, spacing } from '@/constants/theme';
import { useWide } from '@/hooks/useAppWidth';

type Props = {
  children: ReactNode;
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean;
  /** Use the soft background gradient. */
  gradient?: keyof typeof gradients;
  padded?: boolean;
  edges?: Edge[];
  contentStyle?: ViewStyle;
  /** Use more of a laptop's screen (pages with columns). */
  wide?: boolean;
  /** Avoid the keyboard (screens with text inputs). */
  keyboard?: boolean;
};

/** Standard page wrapper: safe area, background, padding, optional scroll. */
export function Screen({
  children,
  scroll = true,
  gradient,
  padded = true,
  edges = ['top'],
  contentStyle,
  keyboard = false,
  wide = false,
}: Props) {
  const laptop = useWide();
  const inner = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.column, padded && styles.padded, wide && laptop && styles.wide, styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, styles.column, padded && styles.padded, contentStyle]}>{children}</View>
  );

  const body = keyboard ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {inner}
    </KeyboardAvoidingView>
  ) : (
    inner
  );

  return (
    <View style={styles.root}>
      {gradient && (
        <LinearGradient colors={gradients[gradient]} style={StyleSheet.absoluteFill} />
      )}
      <SafeAreaView style={styles.flex} edges={edges}>
        {body}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' },
  padded: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  wide: { maxWidth: MAX_WIDE, paddingHorizontal: spacing.xxxl, paddingTop: spacing.xxl },
  scrollContent: { paddingBottom: spacing.xxxl, flexGrow: 1 },
});
