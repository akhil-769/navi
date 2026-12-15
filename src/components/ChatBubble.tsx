import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/constants/theme';
import type { ChatMessage } from '@/types';

type Props = {
  message: ChatMessage;
  onRetry?: () => void;
};

export function ChatBubble({ message, onRetry }: Props) {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAi]}>
      <View
        style={[
          styles.bubble,
          isUser ? styles.user : styles.ai,
          message.status === 'sending' && { opacity: 0.6 },
        ]}>
        <AppText color={isUser ? colors.white : colors.text}>{message.content}</AppText>
      </View>
      {message.status === 'failed' && (
        <Pressable onPress={onRetry} style={styles.failed} accessibilityRole="button" hitSlop={8}>
          <Icon name="refresh" size={14} color={colors.danger} />
          <AppText variant="caption" color={colors.danger}>
            Not sent. Tap to retry
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginVertical: spacing.xs, maxWidth: '85%' },
  rowUser: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  rowAi: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  user: { backgroundColor: colors.forest, borderBottomRightRadius: radius.sm },
  ai: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  failed: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
});
