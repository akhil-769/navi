import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ChatBubble } from '@/components/ChatBubble';
import { ChatWelcome } from '@/components/ChatWelcome';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { CrisisCard } from '@/components/CrisisCard';
import { RememberedNote } from '@/components/RememberedNote';
import { ReportSheet } from '@/components/ReportSheet';
import { Icon } from '@/components/Icon';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { TypingBubble } from '@/components/TypingBubble';
import { config } from '@/constants/config';
import { DEFAULT_COMPANION_NAME, STYLE_CAPTION } from '@/constants/content';
import { colors, MIN_TOUCH, radius, spacing, typography } from '@/constants/theme';
import { friendlyError } from '@/lib/errors';
import { useSession } from '@/providers/SessionProvider';
import { ChatError, fetchMessages, listConversations, streamMessage } from '@/services/chat';
import type { ChatMessage } from '@/types';

/**
 * AI Companion chat.
 * Messages go to the secure `companion-chat` Edge Function; the AI key never reaches the app.
 * Opens the most recent conversation, or the one chosen in Conversations (?c=<id>).
 */
export default function Companion() {
  const router = useRouter();
  const params = useLocalSearchParams<{ c?: string; v?: string }>();
  const { profile } = useSession();
  const companion = profile?.companionName || DEFAULT_COMPANION_NAME;
  const companionStyle = profile?.companionStyle ?? 'listener';
  const firstName = profile?.name.split(' ')[0] ?? '';
  const noReply = `${companion} couldn't reply just now. Please try again.`;

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  /** The reply as it streams in (null when nothing is streaming). */
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [crisisReplies, setCrisisReplies] = useState<Set<string>>(new Set());
  const [remembered, setRemembered] = useState<Record<string, string[]>>({});
  const listRef = useRef<FlatList<ChatMessage>>(null);

  // Load the chosen (or most recent) conversation.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // ?c=new → start empty; ?c=<id> → that conversation; nothing → the most recent one.
        let id = params.c === 'new' ? null : (params.c ?? null);
        if (!params.c) id = (await listConversations(1))[0]?.id ?? null;
        const msgs = id ? await fetchMessages(id) : [];
        if (cancelled) return;
        setConversationId(id);
        setMessages(msgs);
        setCrisisReplies(new Set());
        setSendError(null);
        setLoadState('ready');
      } catch (e) {
        if (cancelled) return;
        setLoadError(friendlyError(e, 'We could not load your conversation.'));
        setLoadState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.c, params.v, loadAttempt]);

  // Keep the newest message (and any crisis card) in view. Runs after the list has laid out.
  useEffect(() => {
    const timers = [50, 300].map((ms) => setTimeout(() => listRef.current?.scrollToEnd({ animated: ms > 50 }), ms));
    return () => timers.forEach(clearTimeout);
  }, [messages, sending, sendError, crisisReplies, streamingText]);

  const send = useCallback(
    async (text: string, replaceId?: string) => {
      const content = text.trim();
      if (!content || content.length > config.maxMessageLength || sending) return;

      const tempId = `temp-${Date.now()}`;
      const pending: ChatMessage = {
        id: tempId,
        role: 'user',
        content,
        createdAt: new Date().toISOString(),
        status: 'sending',
      };
      setMessages((m) => [...m.filter((x) => x.id !== replaceId), pending]);
      setSending(true);
      setSendError(null);
      setStreamingText('');

      try {
        // The reply appears word by word as the AI writes it; it is saved once complete.
        const res = await streamMessage(content, conversationId, (piece) => setStreamingText((t) => (t ?? '') + piece));
        setConversationId(res.conversationId);
        setMessages((m) => [...m.filter((x) => x.id !== tempId), res.userMessage, res.reply]);
        if (res.crisis) setCrisisReplies((s) => new Set(s).add(res.reply.id));
        if (res.remembered.length) setRemembered((r) => ({ ...r, [res.reply.id]: res.remembered }));
      } catch (e) {
        // Keep the message on screen as "not sent" so nothing is lost; it can be retried.
        setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, status: 'failed' } : x)));
        if (e instanceof ChatError && e.code === 'not_found') setConversationId(null);
        setSendError(e instanceof Error ? e.message : noReply);
      } finally {
        setStreamingText(null);
        setSending(false);
      }
    },
    [conversationId, sending, noReply],
  );

  function onSendPress() {
    const text = draft;
    setDraft('');
    void send(text);
  }

  function newConversation() {
    if (sending) return;
    setConversationId(null);
    setMessages([]);
    setCrisisReplies(new Set());
    setSendError(null);
    if (params.c && params.c !== 'new') router.setParams({ c: 'new' });
  }

  const trimmed = draft.trim();
  const tooLong = trimmed.length > config.maxMessageLength;
  const canSend = !!trimmed && !tooLong && !sending && loadState === 'ready';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.who}>
          <CompanionAvatar name={companion} size={38} />
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {companion}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {STYLE_CAPTION[companionStyle]}
            </AppText>
          </View>
        </View>
        <View style={styles.headerActions}>
          <HeaderButton icon="medkit-outline" label="Get help now" onPress={() => router.push('/crisis-support')} />
          <HeaderButton
            icon="mic-outline"
            label="Talk out loud"
            onPress={() => router.push({ pathname: '/voice', params: { c: conversationId ?? 'new' } })}
          />
          <HeaderButton icon="time-outline" label="Previous conversations" onPress={() => router.push('/conversations')} />
          <HeaderButton icon="create-outline" label="Start a new conversation" onPress={newConversation} />
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {loadState === 'loading' ? (
          <LoadingState message="Opening your conversation…" />
        ) : loadState === 'error' ? (
          <View style={styles.centerPad}>
            <ErrorState message={loadError ?? 'Something went wrong.'} onRetry={() => setLoadAttempt((a) => a + 1)} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <>
                <ChatBubble
                  message={item}
                  onRetry={() => send(item.content, item.id)}
                  onReport={item.role === 'assistant' && !item.status ? () => setReportingId(item.id) : undefined}
                />
                {crisisReplies.has(item.id) && <CrisisCard onPress={() => router.push('/crisis-support')} />}
                {remembered[item.id] && (
                  <RememberedNote
                    companion={companion}
                    items={remembered[item.id]}
                    onManage={() => router.push('/memories')}
                  />
                )}
              </>
            )}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              sending ? undefined : (
                <ChatWelcome
                  companion={companion}
                  firstName={firstName}
                  companionStyle={companionStyle}
                  onPick={(text) => void send(text)}
                />
              )
            }
            ListFooterComponent={
              <>
                {sending && !!streamingText && (
                  <ChatBubble
                    message={{ id: 'streaming', role: 'assistant', content: streamingText, createdAt: new Date().toISOString() }}
                  />
                )}
                {sending && !streamingText && <TypingBubble name={companion} />}
                {sendError && !sending && <ErrorState message={sendError} />}
              </>
            }
          />
        )}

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
            onPress={onSendPress}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={[styles.send, !canSend && { opacity: 0.4 }]}>
            <Icon name="arrow-up" size={22} color={colors.white} />
          </Pressable>
        </View>
        {tooLong && (
          <AppText variant="caption" color={colors.danger} style={styles.limit}>
            Messages can be up to {config.maxMessageLength} characters.
          </AppText>
        )}
        <AppText variant="caption" color={colors.textFaint} center style={styles.note}>
          {companion} is an AI, not a person or a professional. Long-press a reply to report it.
        </AppText>
      </KeyboardAvoidingView>
      <ReportSheet
        messageId={reportingId}
        onClose={() => setReportingId(null)}
        onGetHelp={() => {
          setReportingId(null);
          router.push('/crisis-support');
        }}
      />
    </SafeAreaView>
  );
}

function HeaderButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={22} color={colors.forest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centerPad: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1, marginRight: spacing.md },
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
