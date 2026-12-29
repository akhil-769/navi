import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { FadeIn } from '@/components/FadeIn';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/constants/theme';
import { withoutEmoji } from '@/lib/text';
import type { ChatMessage } from '@/types';

type Props = {
  message: ChatMessage;
  onRetry?: () => void;
  /** Long-press (or the accessibility action) to report an AI reply. */
  onReport?: () => void;
};

export function ChatBubble({ message, onRetry, onReport }: Props) {
  const isUser = message.role === 'user';
  return (
    <FadeIn style={[styles.row, isUser ? styles.rowUser : styles.rowAi]}>
      <Pressable
        onLongPress={onReport}
        delayLongPress={400}
        disabled={!onReport}
        accessibilityHint={onReport ? 'Long press to report this reply' : undefined}
        accessibilityActions={onReport ? [{ name: 'report', label: 'Report this reply' }] : undefined}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'report' && onReport?.()}
        style={[
          styles.bubble,
          isUser ? styles.user : styles.ai,
          message.status === 'sending' && { opacity: 0.6 },
        ]}>
        <AppText color={isUser ? colors.white : colors.text} selectable={!onReport}>
          {/* An AI reply of nothing but emoji still needs something to show. */}
          {isUser ? message.content : withoutEmoji(message.content) || '…'}
        </AppText>
      </Pressable>
      {message.status === 'failed' && (
        <Pressable onPress={onRetry} style={styles.failed} accessibilityRole="button" hitSlop={8}>
          <Icon name="refresh" size={14} color={colors.danger} />
          <AppText variant="caption" color={colors.danger}>
            Not sent. Tap to retry
          </AppText>
        </Pressable>
      )}
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  row: { marginVertical: spacing.xs, maxWidth: '85%' },
  rowUser: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  rowAi: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  user: { backgroundColor: colors.ink, borderBottomRightRadius: radius.sm },
  ai: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderBottomLeftRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  failed: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs, minHeight: 32 },
});
