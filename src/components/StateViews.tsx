import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, spacing } from '@/constants/theme';

/** Loading, empty and error states shared by every screen. */

export function LoadingState({ message, fullscreen }: { message?: string; fullscreen?: boolean }) {
  return (
    <View style={[styles.center, fullscreen && styles.fullscreen]}>
      <ActivityIndicator color={colors.sageDeep} size="large" />
      {message && (
        <AppText variant="caption" color={colors.textMuted} center>
          {message}
        </AppText>
      )}
    </View>
  );
}

export function EmptyState({
  icon = 'leaf-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={styles.iconBubble}>
        <Icon name={icon} size={28} color={colors.sageDeep} />
      </View>
      <AppText variant="heading" center>
        {title}
      </AppText>
      {message && (
        <AppText color={colors.textMuted} center>
          {message}
        </AppText>
      )}
      {actionLabel && onAction && (
        <PrimaryButton title={actionLabel} onPress={onAction} variant="secondary" compact />
      )}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={[styles.center, styles.error]} accessibilityRole="alert">
      <Icon name="alert-circle-outline" size={26} color={colors.danger} />
      <AppText color={colors.danger} center>
        {message}
      </AppText>
      {onRetry && <PrimaryButton title="Try again" onPress={onRetry} variant="secondary" compact />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  fullscreen: { flex: 1, backgroundColor: colors.background },
  iconBubble: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.sageSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { backgroundColor: colors.dangerLight, borderRadius: 16 },
});
