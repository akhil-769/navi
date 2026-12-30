import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputKeyPressEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ChatBubble } from '@/components/ChatBubble';
import { ChatWelcome } from '@/components/ChatWelcome';
import { CHECKIN_OPTIONS, CheckInSheet, CheckInSuggestion } from '@/components/MoodCheckIn';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { CrisisCard } from '@/components/CrisisCard';
import { RememberedNote } from '@/components/RememberedNote';
import { ReportSheet } from '@/components/ReportSheet';
import { Icon } from '@/components/Icon';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { TypingBubble } from '@/components/TypingBubble';
import { config } from '@/constants/config';
import { CHAT_ACTIVITIES, DEFAULT_COMPANION_NAME, STYLE_CAPTION } from '@/constants/content';
import { colors, gradients, MIN_TOUCH, radius, spacing, tapArea, typography } from '@/constants/theme';
import { useVoiceCheckIn } from '@/hooks/useVoiceCheckIn';
import { needsTimeMark, timeMark } from '@/lib/chatTime';
import { friendlyError } from '@/lib/errors';
import { listeningLanguage } from '@/lib/voice';
import { useSession } from '@/providers/SessionProvider';
import { useAppWidth } from '@/hooks/useAppWidth';
import { ChatError, fetchMessages, listConversations, streamMessage } from '@/services/chat';
import { listen, listeningSupported, requestMicPermission } from '@/services/voice';
import type { ChatMessage } from '@/types';

/**
 * AI Companion chat.
 * Messages go to the secure `companion-chat` Edge Function; the AI key never reaches the app.
 * Opens the most recent conversation, or the one chosen in Conversations (?c=<id>).
 */
export default function Companion() {
  const router = useRouter();
  const params = useLocalSearchParams<{ c?: string; v?: string; say?: string; n?: string }>();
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
  const checkInState = useVoiceCheckIn();
  // Dictation: speak instead of typing. Words go into the message box to check before sending.
  const [dictating, setDictating] = useState(false);
  const [dictateNote, setDictateNote] = useState<string | null>(null);
  const stopDictation = useRef<(() => void) | null>(null);
  const [canDictate] = useState(() => listeningSupported());
  useEffect(() => () => stopDictation.current?.(), []);

  async function toggleDictation() {
    if (dictating) {
      stopDictation.current?.();
      stopDictation.current = null;
      setDictating(false);
      return;
    }
    setDictateNote(null);
    const permission = await requestMicPermission();
    if (permission !== 'granted') {
      setDictateNote(
        permission === 'blocked'
          ? 'Microphone access is off for NaVi. You can turn it on in your phone settings.'
          : 'NaVi needs the microphone to hear you. You can keep typing instead.',
      );
      return;
    }
    const before = draft.trim() ? `${draft.trim()} ` : '';
    setDictating(true);
    stopDictation.current = listen({
      lang: listeningLanguage(profile?.chatPrefs.scriptPref, profile?.preferredLanguage),
      onText: (t) => setDraft(before + t),
      onFinal: (t) => {
        setDraft((before + t).slice(0, config.maxMessageLength));
        setDictating(false);
        stopDictation.current = null;
      },
      onError: (e) => {
        setDictating(false);
        stopDictation.current = null;
        setDictateNote(e === 'no-speech' ? "I didn't catch that. Tap the mic and try again." : 'Voice typing is not available right now.');
      },
      onCues: checkInState.enabled ? checkInState.onCues : undefined,
    });
  }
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
        const res = await streamMessage(
          content,
          conversationId,
          (piece) => setStreamingText((t) => (t ?? '') + piece),
          checkInState.checkIn,
        );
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
    [conversationId, sending, noReply, checkInState.checkIn],
  );

  // Another screen can start the chat with a message (Home's "Another one"). Sent once per tap.
  const handledSay = useRef<string | null>(null);
  useEffect(() => {
    if (!params.say || loadState !== 'ready') return;
    const tag = `${params.n ?? ''}:${params.say}`;
    if (handledSay.current === tag) return;
    handledSay.current = tag;
    const text = params.say.slice(0, 200);
    // Deferred a tick so it isn't a state change inside the effect itself. Not cancelled on
    // re-render: it has already been marked as handled and must still be sent.
    setTimeout(() => {
      void send(text);
      router.setParams({ say: undefined, n: undefined });
    }, 0);
  }, [params.say, params.n, loadState, send, router]);

  function onSendPress() {
    if (!canSend) return;
    const text = draft;
    setDraft('');
    void send(text);
  }

  // On a computer keyboard, Enter sends and Shift+Enter starts a new line (as in most chat apps).
  // Phones keep their normal keyboard, where the return key adds a new line.
  function onKeyPress(e: TextInputKeyPressEvent) {
    if (Platform.OS !== 'web') return;
    const ev = e.nativeEvent as { key: string; shiftKey?: boolean; isComposing?: boolean };
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      e.preventDefault();
      onSendPress();
    }
  }

  function newConversation() {
    if (sending) return;
    setConversationId(null);
    setMessages([]);
    setCrisisReplies(new Set());
    setSendError(null);
    if (params.c && params.c !== 'new') router.setParams({ c: 'new' });
  }

  const width = useAppWidth();
  const trimmed = draft.trim();
  const tooLong = trimmed.length > config.maxMessageLength;
  const canSend = !!trimmed && !tooLong && !sending && loadState === 'ready';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <LinearGradient colors={gradients.companion} style={StyleSheet.absoluteFill} />
      <View style={[styles.header, { paddingHorizontal: Math.max(width < 360 ? spacing.md : spacing.xl, (width - MAX_CHAT) / 2 + spacing.lg) }]}>
        <View style={styles.who}>
          <CompanionAvatar name={companion} size={38} breathing={sending} />
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {companion}
            </AppText>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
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

      <KeyboardAvoidingView style={[styles.flex, styles.column]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
            renderItem={({ item, index }) => (
              <>
                {needsTimeMark(messages[index - 1]?.createdAt, item.createdAt) && (
                  <AppText variant="caption" color={colors.textFaint} center style={styles.timeMark}>
                    {timeMark(item.createdAt)}
                  </AppText>
                )}
                <ChatBubble
                  companion={companion}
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
                  profession={profile?.profession}
                  age={profile?.age}
                  onPick={(text) => void send(text)}
                />
              )
            }
            ListFooterComponent={
              <>
                {sending && !!streamingText && (
                  <ChatBubble
                    companion={companion}
                    message={{ id: 'streaming', role: 'assistant', content: streamingText, createdAt: new Date().toISOString() }}
                  />
                )}
                {sending && !streamingText && <TypingBubble name={companion} />}
                {sendError && !sending && <ErrorState message={sendError} />}
              </>
            }
          />
        )}

        {loadState === 'ready' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.activityRow}
            contentContainerStyle={styles.activities}
            accessibilityLabel="Games and things to do together">
            <ActivityChip
              label={
                checkInState.checkIn
                  ? `Feeling ${CHECKIN_OPTIONS.find((o) => o.value === checkInState.checkIn!.mood)!.label.toLowerCase()} · change`
                  : 'Mood check-in'
              }
              onPress={checkInState.open}
            />
            <ActivityChip label="Calm toys" onPress={() => router.push('/games')} />
            {CHAT_ACTIVITIES.map((a) => (
              <ActivityChip
                key={a.label}
                label={a.label}
                disabled={sending}
                onPress={() => void send(a.message)}
              />
            ))}
          </ScrollView>
        )}

        {checkInState.suggestion && (
          <CheckInSuggestion
            suggestion={checkInState.suggestion}
            language={checkInState.language}
            onAccept={checkInState.open}
            onDecline={checkInState.decline}
          />
        )}
        {checkInState.sheetOpen && (
          <CheckInSheet
            language={checkInState.language}
            initial={checkInState.checkIn?.mood ?? null}
            onConfirm={(c) => void checkInState.confirm(c)}
            onSkip={checkInState.skip}
          />
        )}
        {checkInState.saveError && (
          <AppText variant="caption" color={colors.danger} style={styles.limit}>
            {checkInState.saveError}
          </AppText>
        )}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onKeyPress={onKeyPress}
            placeholder="Type a message…"
            placeholderTextColor={colors.textFaint}
            multiline
            {...webRows(draft, width)}
            style={styles.input}
            accessibilityLabel="Message"
          />
          {canDictate && (
            <Pressable
              onPress={() => void toggleDictation()}
              accessibilityRole="button"
              accessibilityLabel={dictating ? 'Stop voice typing' : 'Speak instead of typing'}
              style={[styles.mic, dictating && styles.micOn]}>
              <Icon name={dictating ? 'mic' : 'mic-outline'} size={22} color={dictating ? colors.white : colors.ink} />
            </Pressable>
          )}
          <Pressable
            onPress={onSendPress}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={[styles.send, !canSend && { opacity: 0.4 }]}>
            <Icon name="arrow-up" size={22} color={colors.white} />
          </Pressable>
        </View>
        {(dictating || dictateNote) && (
          <AppText variant="caption" color={dictateNote ? colors.danger : colors.textMuted} style={styles.limit}>
            {dictateNote ?? 'Listening… tap the mic when you are done. Check the words, then send.'}
          </AppText>
        )}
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

/** Widest the conversation gets on tablets and computers. */
const MAX_CHAT = 720;

/** Browsers do not grow the message box by themselves: one line at first, up to five as the message gets longer. */
function webRows(text: string, width: number): object | null {
  if (Platform.OS !== 'web') return null;
  const perLine = Math.max(16, Math.floor((Math.min(width, MAX_CHAT) - 180) / 8.5));
  const lines = text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0);
  return { rows: Math.min(5, lines) };
}

function ActivityChip({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.activity, pressed && styles.activityPressed, disabled && { opacity: 0.5 }]}>
      <AppText variant="label" color={colors.ink}>
        {label}
      </AppText>
    </Pressable>
  );
}

function HeaderButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={tapArea(10)} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={22} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_CHAT, alignSelf: 'center' },
  centerPad: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: 'rgba(251, 250, 252, 0.85)',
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
    // The rounded box already shows focus; drop the browser's square outline.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  mic: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  micOn: { backgroundColor: colors.danger, borderColor: colors.danger },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityRow: { flexGrow: 0, flexShrink: 0 },
  activities: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, alignItems: 'center' },
  activity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderColor: colors.skyLight,
  },
  activityPressed: { backgroundColor: colors.skyLight, transform: [{ scale: 0.96 }] },
  limit: { marginHorizontal: spacing.xl, marginTop: spacing.xs },
  timeMark: { marginTop: spacing.md, marginBottom: spacing.xs },
  note: { marginVertical: spacing.sm, marginHorizontal: spacing.xl },
});
