import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ChatBubble } from '@/components/ChatBubble';
import { Icon } from '@/components/Icon';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { config } from '@/constants/config';
import { colors, MIN_TOUCH, radius, spacing, typography } from '@/constants/theme';
import type { ChatMessage } from '@/types';

/**
 * AI Companion chat.
 * Phase 1: full chat UI. Sending shows a clear "not connected" message instead of a fake reply.
 * Phase 4 connects this to the secure `companion-chat` Edge Function and saves history.
 */
export default function Companion() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const trimmed = draft.trim();
  const tooLong = trimmed.length > config.maxMessageLength;

  function send() {
    if (!trimmed || tooLong) return;
    const msg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
      status: 'failed',
    };
    setMessages((m) => [...m, msg]);
    setDraft('');
    setError('The AI companion is not connected yet. It will be set up in a later milestone.');
  }

  function newConversation() {
    setMessages([]);
    setError(null);
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <AppText variant="heading">NaVi</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Your supportive companion
          </AppText>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/crisis-support')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Get help now">
            <Icon name="medkit-outline" size={22} color={colors.textMuted} />
          </Pressable>
          <Pressable
            onPress={newConversation}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Start a new conversation">
            <Icon name="create-outline" size={22} color={colors.forest} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <ChatBubble message={item} />}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="NaVi is listening"
              message="Say whatever is on your mind. There's no right or wrong way to start."
            />
          }
          ListFooterComponent={error ? <ErrorState message={error} /> : undefined}
        />

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a message…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={styles.input}
            accessibilityLabel="Message"
          />
          <Pressable
            onPress={send}
            disabled={!trimmed || tooLong}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={[styles.send, (!trimmed || tooLong) && { opacity: 0.4 }]}>
            <Icon name="arrow-up" size={22} color={colors.white} />
          </Pressable>
        </View>
        {tooLong && (
          <AppText variant="caption" color={colors.danger} style={styles.limit}>
            Messages can be up to {config.maxMessageLength} characters.
          </AppText>
        )}
        <AppText variant="caption" color={colors.textFaint} center style={styles.note}>
          NaVi is an AI, not a person or a professional.
        </AppText>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerActions: { flexDirection: 'row', gap: spacing.xl },
  list: { padding: spacing.lg, flexGrow: 1, justifyContent: 'flex-end', gap: spacing.xs },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    padding: spacing.xs,
    paddingLeft: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    ...typography.body,
    flex: 1,
    color: colors.text,
    maxHeight: 120,
    minHeight: MIN_TOUCH - 8,
    paddingVertical: spacing.sm,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  limit: { marginHorizontal: spacing.xl, marginTop: spacing.xs },
  note: { marginVertical: spacing.sm },
});
