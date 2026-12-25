import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppSwitch } from '@/components/AppSwitch';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { CheckInSheet, CheckInSuggestion } from '@/components/MoodCheckIn';
import { ListeningRings } from '@/components/ListeningRings';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { DEFAULT_COMPANION_NAME } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import { toLocalDateKey } from '@/lib/dates';
import { useVoiceCheckIn } from '@/hooks/useVoiceCheckIn';
import {
  forSpeech,
  listeningLanguage,
  speechLanguage,
  takeSentences,
  voiceForText,
  voiceTone,
  type VoiceTone,
} from '@/lib/voice';
import { useSession } from '@/providers/SessionProvider';
import { withoutEmoji } from '@/lib/text';
import { ChatError, streamMessage } from '@/services/chat';
import { fetchMoodBetween } from '@/services/mood';
import type { MoodEntry } from '@/types';
import {
  listen,
  listeningSupported,
  requestMicPermission,
  speak,
  stopSpeaking,
  type ListenError,
} from '@/services/voice';

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';

const TONE_CAPTION: Record<VoiceTone['name'], string | null> = {
  calm: null,
  soft: 'Speaking softly',
  slow: 'Speaking slowly and steadily',
  bright: 'Speaking brightly',
};

/**
 * Talk out loud with the companion: listen → reply (spoken as it is written) → listen again.
 * Uses the phone's own speech recognition and voice. Messages are saved like typed ones.
 * Safety: crisis replies are spoken in full, "Get help now" appears, and listening does not resume.
 */
export default function Voice() {
  const router = useRouter();
  const params = useLocalSearchParams<{ c?: string }>();
  const { profile } = useSession();
  // Today's check-in (if any) sets the starting tone of voice.
  const [todayEntry, setTodayEntry] = useState<MoodEntry | null>(null);
  useEffect(() => {
    let cancelled = false;
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    fetchMoodBetween(toLocalDateKey(today), toLocalDateKey(tomorrow))
      .then((list) => !cancelled && setTodayEntry(list[0] ?? null))
      .catch(() => undefined); // optional: the voice simply stays calm
    return () => {
      cancelled = true;
    };
  }, []);
  const companion = profile?.companionName || DEFAULT_COMPANION_NAME;
  // Hearing follows the person's script setting; each sentence is spoken in a voice that fits its script.
  const lang = listeningLanguage(profile?.chatPrefs.scriptPref, profile?.preferredLanguage);
  const voiceLang = speechLanguage(profile?.preferredLanguage);
  const checkInState = useVoiceCheckIn();
  const waitingForCheckIn = useRef(false);
  useEffect(() => {
    waitingForCheckIn.current = !!checkInState.suggestion || checkInState.sheetOpen;
  }, [checkInState.suggestion, checkInState.sheetOpen]);
  const supported = listeningSupported();

  const [phase, setPhase] = useState<Phase>('idle');
  const [heard, setHeard] = useState('');
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [handsFree, setHandsFree] = useState(true);
  const [tone, setTone] = useState<VoiceTone | null>(null);

  const conversationId = useRef<string | null>(params.c && params.c !== 'new' ? params.c : null);
  const active = useRef(false);
  const cancelListen = useRef<(() => void) | null>(null);
  const pending = useRef(0);
  const replyDone = useRef(false);
  const handsFreeRef = useRef(true);
  /** What to do after a reply has been spoken (set below, so the turn can loop). */
  const nextTurn = useRef<() => void>(() => undefined);

  const stopAll = useCallback(() => {
    active.current = false;
    cancelListen.current?.();
    cancelListen.current = null;
    pending.current = 0;
    stopSpeaking();
    setPhase('idle');
  }, []);

  // Never keep listening or talking once the user leaves this screen or the app.
  useFocusEffect(useCallback(() => stopAll, [stopAll]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && stopAll());
    return () => sub.remove();
  }, [stopAll]);

  function afterSpeaking(wasCrisis: boolean) {
    if (!active.current) return;
    // A check-in question is waiting: stop listening so the person can answer (or ignore it) calmly.
    if (wasCrisis || !handsFreeRef.current || waitingForCheckIn.current) {
      active.current = false;
      setPhase('idle');
      return;
    }
    nextTurn.current();
  }

  async function send(text: string) {
    setPhase('thinking');
    setReply('');
    setCrisis(false);
    const t = voiceTone(todayEntry, text);
    setTone(t);
    pending.current = 0;
    replyDone.current = false;
    let buffer = '';
    let isCrisis = false;
    const say = (sentence: string) => {
      const spoken = forSpeech(sentence);
      if (!spoken || !active.current) return;
      pending.current += 1;
      setPhase('speaking');
      speak(spoken, t, voiceForText(spoken, voiceLang), () => {
        pending.current = Math.max(0, pending.current - 1);
        if (pending.current === 0 && replyDone.current) afterSpeaking(isCrisis);
      });
    };
    try {
      const result = await streamMessage(text, conversationId.current, (piece) => {
        setReply((r) => r + piece);
        buffer += piece;
        const { ready, rest } = takeSentences(buffer);
        buffer = rest;
        ready.forEach(say);
      }, checkInState.checkIn);
      conversationId.current = result.conversationId;
      isCrisis = result.crisis;
      setCrisis(result.crisis);
      setReply(result.reply.content);
      replyDone.current = true;
      say(buffer);
      if (pending.current === 0) afterSpeaking(isCrisis);
    } catch (e) {
      active.current = false;
      stopSpeaking();
      setPhase('idle');
      setNotice(e instanceof ChatError ? e.message : `${companion} couldn't reply just now. Please try again.`);
    }
  }

  async function startListening() {
    setNotice(null);
    const permission = await requestMicPermission();
    if (permission !== 'granted') {
      setBlocked(permission === 'blocked');
      setNotice(
        permission === 'blocked'
          ? 'Microphone access is turned off for NaVi in your phone settings.'
          : 'NaVi needs the microphone to hear you. You can still type in the chat.',
      );
      return;
    }
    active.current = true;
    setPhase('listening');
    setHeard('');
    cancelListen.current = listen({
      lang,
      onText: setHeard,
      onFinal: (text) => {
        cancelListen.current = null;
        if (!active.current) return;
        if (!text) {
          active.current = false;
          setPhase('idle');
          setNotice("I didn't catch that. Tap the circle when you're ready.");
          return;
        }
        void send(text);
      },
      onCues: checkInState.enabled ? checkInState.onCues : undefined,
      onError: (e: ListenError) => {
        cancelListen.current = null;
        active.current = false;
        setPhase('idle');
        setNotice(
          e === 'no-speech'
            ? "I didn't hear anything. Tap the circle when you're ready."
            : e === 'not-allowed'
              ? 'NaVi needs the microphone to hear you.'
              : e === 'network'
                ? "Your phone's speech service needs a connection right now. Please try again."
                : "Listening didn't work just now. Please try again, or type in the chat.",
        );
      },
    });
  }
  useEffect(() => {
    nextTurn.current = () => void startListening();
  });


  function onCircle() {
    if (phase === 'idle') void startListening();
    else stopAll();
  }

  function end() {
    stopAll();
    // Back to the chat, showing this conversation (with everything said out loud).
    router.navigate({
      pathname: '/companion',
      params: { c: conversationId.current ?? 'new', v: String(Date.now()) },
    });
  }

  if (!supported) {
    return (
      <Screen gradient="companion" edges={['bottom']}>
        <Card style={{ marginTop: spacing.xl, gap: spacing.md }}>
          <AppText variant="heading">Talking out loud needs the NaVi app</AppText>
          <AppText color={colors.textMuted}>
            Voice uses your phone&apos;s own speech recognition, which is only available in the installed NaVi app
            (not in Expo Go or this browser). You can still chat with {companion} by typing.
          </AppText>
          <PrimaryButton title={`Chat with ${companion}`} onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  const status =
    phase === 'listening'
      ? 'Listening…'
      : phase === 'thinking'
        ? `${companion} is thinking…`
        : phase === 'speaking'
          ? `${companion} is speaking`
          : 'Tap the circle and talk';

  return (
    <Screen gradient="companion" edges={['bottom']}>
      <View style={styles.center}>
        <ListeningRings size={170} gap={22} strength={phase === 'listening' ? 0.9 : 0.45}>
          <BreathingCircle
            phase={phase}
            onPress={onCircle}
            label={phase === 'idle' ? 'Start talking' : phase === 'listening' ? 'Stop listening' : 'Stop'}
          />
        </ListeningRings>
        <AppText variant="title" center style={{ marginTop: 22 * 3 + spacing.xl }} accessibilityLiveRegion="polite">
          {status}
        </AppText>
        {phase === 'speaking' && tone && TONE_CAPTION[tone.name] && (
          <AppText variant="caption" color={colors.textMuted} center>
            {TONE_CAPTION[tone.name]}
          </AppText>
        )}

        <View style={styles.captions}>
          {heard ? (
            <AppText color={colors.textMuted} center numberOfLines={3}>
              “{heard}”
            </AppText>
          ) : null}
          {reply ? (
            <AppText center style={{ marginTop: spacing.md }} numberOfLines={crisis ? undefined : 8}>
              {withoutEmoji(reply) || '…'}
            </AppText>
          ) : null}
        </View>

        {checkInState.suggestion && phase !== 'listening' && (
          <View style={styles.checkIn}>
            <CheckInSuggestion
              suggestion={checkInState.suggestion}
              language={checkInState.language}
              onAccept={() => {
                stopAll();
                checkInState.open();
              }}
              onDecline={checkInState.decline}
            />
          </View>
        )}
        {checkInState.sheetOpen && (
          <View style={styles.checkIn}>
            <CheckInSheet
              language={checkInState.language}
              initial={checkInState.checkIn?.mood ?? null}
              onConfirm={(c) => void checkInState.confirm(c)}
              onSkip={checkInState.skip}
            />
          </View>
        )}

        {notice && (
          <AppText color={colors.textMuted} center style={{ marginTop: spacing.md }} accessibilityRole="alert">
            {notice}
          </AppText>
        )}
        {blocked && (
          <PrimaryButton
            title="Open phone settings"
            variant="secondary"
            compact
            onPress={() => Linking.openSettings()}
            style={{ marginTop: spacing.sm }}
          />
        )}
        {crisis && (
          <PrimaryButton
            title="Get help now"
            variant="danger"
            onPress={() => {
              stopAll();
              router.push('/crisis-support');
            }}
            style={{ marginTop: spacing.lg, alignSelf: 'stretch' }}
          />
        )}
      </View>

      <View style={styles.footer}>
        <View style={styles.switchRow}>
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
            Keep listening after each reply
          </AppText>
          <AppSwitch
            value={handsFree}
            onValueChange={(v) => {
              setHandsFree(v);
              handsFreeRef.current = v;
            }}
            accessibilityLabel="Keep listening after each reply"
          />
        </View>
        <PrimaryButton title="End and see the chat" variant="secondary" onPress={end} />
        <AppText variant="caption" color={colors.textFaint} center>
          {companion} is an AI, not a person. Your phone&apos;s speech service turns your voice into text (on
          many phones this is Google&apos;s service). NaVi never records audio; it only receives the text.
        </AppText>
      </View>
    </Screen>
  );
}

/** A soft circle that breathes while listening or speaking (still when reduce-motion is on). */
function BreathingCircle({ phase, onPress, label }: { phase: Phase; onPress: () => void; label: string }) {
  const [scale] = useState(() => new Animated.Value(1));
  const moving = phase === 'listening' || phase === 'speaking';
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce || !moving) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(scale, { toValue: 1.08, duration: phase === 'listening' ? 900 : 1400, useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1, duration: phase === 'listening' ? 900 : 1400, useNativeDriver: true }),
          ]),
        );
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
      scale.setValue(1);
    };
  }, [moving, phase, scale]);

  const icon = phase === 'idle' ? 'mic-outline' : phase === 'listening' ? 'mic' : phase === 'thinking' ? 'ellipsis-horizontal' : 'volume-medium-outline';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Animated.View
        style={[
          styles.circle,
          phase === 'listening' && { backgroundColor: colors.royal },
          { transform: [{ scale }] },
        ]}>
        <Icon name={icon} size={56} color={phase === 'listening' ? colors.white : colors.ink} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  checkIn: { alignSelf: 'stretch', marginTop: spacing.md, marginHorizontal: -spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: spacing.xxxl + spacing.xl },
  circle: {
    width: 170,
    height: 170,
    borderRadius: radius.pill,
    backgroundColor: colors.skyLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: colors.white,
  },
  captions: { marginTop: spacing.xl, minHeight: 60, alignSelf: 'stretch', paddingHorizontal: spacing.md },
  footer: { gap: spacing.md, paddingBottom: spacing.lg },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
