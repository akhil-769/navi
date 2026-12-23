import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import type { VoiceTone } from '@/lib/voice';
import { countWords, type CueTimeline } from '@/lib/voiceCues';

/**
 * Voice in and out, on the device.
 *  - Speaking uses the phone's own text-to-speech (works everywhere, including Expo Go).
 *  - Listening uses the phone's speech recognition. It needs the installed app (APK), because Expo Go
 *    does not include it, so the module is loaded defensively and voice input is simply unavailable there.
 * NaVi never records or uploads audio itself; it only receives the recognised text, like a typed message.
 * The phone's speech service may process audio (on many Android phones that is Google's service);
 * on-device recognition is used whenever the phone offers it.
 */

type RecognitionPackage = typeof import('expo-speech-recognition');
let recognition: RecognitionPackage | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  recognition = require('expo-speech-recognition') as RecognitionPackage;
} catch {
  recognition = null; // Expo Go: no native module
}
const module = () => recognition?.ExpoSpeechRecognitionModule ?? null;

export function listeningSupported(): boolean {
  try {
    return !!module()?.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export type MicPermission = 'granted' | 'denied' | 'blocked' | 'unsupported';

/** Asks for the microphone only when the user has just tapped to talk, never again once blocked. */
export async function requestMicPermission(): Promise<MicPermission> {
  const m = module();
  if (!m) return 'unsupported';
  const current = await m.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'blocked';
  const result = await m.requestPermissionsAsync();
  if (result.granted) return 'granted';
  return result.canAskAgain ? 'denied' : 'blocked';
}

export type ListenError = 'no-speech' | 'not-allowed' | 'network' | 'unavailable' | 'other';

/**
 * Listens for one thing the user says. Calls onText with the words so far, then onFinal once
 * (empty string if nothing was understood). Returns a function that cancels listening.
 */
export function listen(options: {
  lang: string;
  onText: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (error: ListenError) => void;
  /**
   * Only when the person has agreed to voice check-ins: called once, before onFinal, with the
   * timing and volume numbers of what they said (never audio). See lib/voiceCues.
   */
  onCues?: (timeline: CueTimeline) => void;
}): () => void {
  const m = module();
  if (!m) {
    options.onError('unavailable');
    return () => undefined;
  }
  let latest = '';
  let finished = false;
  const measuring = !!options.onCues;
  const timeline: CueTimeline = { speechStart: null, results: [], volumes: [] };
  let triedNetwork = false;
  const finish = (text: string) => {
    if (finished) return;
    finished = true;
    cleanup();
    if (measuring) {
      try {
        options.onCues!(timeline);
      } catch {
        /* cues are optional: never block the conversation */
      }
    }
    options.onFinal(text.trim());
  };
  const subs = [
    m.addListener('result', (e) => {
      latest = e.results[0]?.transcript ?? latest;
      if (measuring) {
        timeline.results.push({ t: Date.now(), words: countWords(latest) });
        const segments = e.results[0]?.segments;
        if (e.isFinal && segments?.length) timeline.segments = segments;
      }
      options.onText(latest);
      if (e.isFinal) finish(latest);
    }),
    m.addListener('error', (e) => {
      // On-device recognition can be missing for a language: quietly fall back to the phone's service.
      if (!triedNetwork && onDevice && (e.error === 'language-not-supported' || e.error === 'service-not-allowed')) {
        triedNetwork = true;
        start(false);
        return;
      }
      if (finished) return;
      finished = true;
      cleanup();
      if (e.error === 'no-speech' || e.error === 'speech-timeout') options.onError('no-speech');
      else if (e.error === 'not-allowed') options.onError('not-allowed');
      else if (e.error === 'network') options.onError('network');
      else if (e.error === 'aborted') return;
      else options.onError('other');
    }),
    m.addListener('end', () => finish(latest)),
    ...(measuring
      ? [
          m.addListener('speechstart', () => {
            timeline.speechStart ??= Date.now();
          }),
          m.addListener('volumechange', (e) => {
            if (timeline.volumes.length < 2000) timeline.volumes.push(e.value);
          }),
        ]
      : []),
  ];
  const cleanup = () => subs.forEach((s) => s.remove());

  // Prefer recognition that stays on the phone when the device offers it.
  let onDevice = false;
  try {
    onDevice = Platform.OS === 'android' && m.supportsOnDeviceRecognition();
  } catch {
    onDevice = false;
  }
  const start = (useOnDevice: boolean) =>
    m.start({
      lang: options.lang,
      interimResults: true,
      continuous: false,
      maxAlternatives: 1,
      requiresOnDeviceRecognition: useOnDevice,
      addsPunctuation: true,
      // Volume level only (no audio is kept), and only with consent.
      volumeChangeEventOptions: { enabled: measuring, intervalMillis: 150 },
    });
  start(onDevice);

  return () => {
    if (finished) return;
    finished = true;
    cleanup();
    try {
      m.abort();
    } catch {
      /* already stopped */
    }
  };
}

/** Speaks one piece of a reply. Pieces queue up and play in order. */
export function speak(text: string, tone: VoiceTone, language: string, onEnd: () => void): void {
  Speech.speak(text, {
    language,
    rate: tone.rate,
    pitch: tone.pitch,
    onDone: onEnd,
    onStopped: onEnd,
    onError: onEnd,
  });
}

export function stopSpeaking(): void {
  void Speech.stop();
}
