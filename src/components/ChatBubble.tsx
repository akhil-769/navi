import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { FadeIn } from '@/components/FadeIn';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/constants/theme';
import { replyBubbles } from '@/lib/text';
import type { ChatMessage } from '@/types';

type Props = {
  message: ChatMessage;
  /** The companion's chosen name, for the small picture beside its replies. */
  companion: string;
  onRetry?: () => void;
  /** Long-press (or the accessibility action) to report an AI reply. */
  onReport?: () => void;
};

export const CHAT_AVATAR = 30;

/** One message. A reply with separate thoughts arrives as separate bubbles, the way people text. */
export function ChatBubble({ message, companion, onRetry, onReport }: Props) {
  if (message.role === 'user') {
    return (
      <FadeIn style={[styles.row, styles.rowUser]}>
        <View style={[styles.bubble, styles.user, message.status === 'sending' && { opacity: 0.6 }]}>
          <AppText color={colors.white} selectable>
            {message.content}
          </AppText>
        </View>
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

  const found = replyBubbles(message.content);
  // An AI reply of nothing but emoji still needs something to show.
  const bubbles = found.length ? found : ['…'];
  return (
    <View style={[styles.row, styles.rowAi]}>
      <CompanionAvatar name={companion} size={CHAT_AVATAR} />
      <View style={styles.stack}>
        {bubbles.map((text, i) => (
          <FadeIn key={i}>
            <Pressable
              onLongPress={onReport}
              delayLongPress={400}
              disabled={!onReport}
              accessibilityHint={onReport ? 'Long press to report this reply' : undefined}
              accessibilityActions={onReport ? [{ name: 'report', label: 'Report this reply' }] : undefined}
              onAccessibilityAction={(e) => e.nativeEvent.actionName === 'report' && onReport?.()}
              style={[styles.bubble, styles.ai, i === bubbles.length - 1 && styles.aiLast]}>
              <AppText selectable={!onReport}>{text}</AppText>
            </Pressable>
          </FadeIn>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginVertical: spacing.sm - 2 },
  rowUser: { alignSelf: 'flex-end', alignItems: 'flex-end', maxWidth: '80%' },
  rowAi: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, alignSelf: 'flex-start', maxWidth: '90%' },
  stack: { flexShrink: 1, alignItems: 'flex-start', gap: spacing.xs },
  bubble: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm + 2, borderRadius: radius.lg },
  user: { backgroundColor: colors.royal, borderBottomRightRadius: spacing.xs + 2 },
  ai: {
    backgroundColor: colors.white,
    shadowColor: colors.ink,
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  aiLast: { borderBottomLeftRadius: spacing.xs + 2 },
  failed: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs, minHeight: 32 },
});
