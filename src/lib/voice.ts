import type { MoodEntry } from '@/types';

/**
 * How the companion's voice sounds. Always calm; it adapts gently to how the person seems:
 *  - soft:   a little lower and slower when they are sad or low
 *  - slow:   slower and steady when they are stressed or anxious
 *  - bright: a touch livelier when they are happy
 */
export type ToneName = 'calm' | 'soft' | 'slow' | 'bright';
export interface VoiceTone {
  name: ToneName;
  rate: number;
  pitch: number;
}

const TONES: Record<ToneName, VoiceTone> = {
  calm: { name: 'calm', rate: 0.92, pitch: 1.0 },
  soft: { name: 'soft', rate: 0.86, pitch: 0.94 },
  slow: { name: 'slow', rate: 0.8, pitch: 0.98 },
  bright: { name: 'bright', rate: 1.02, pitch: 1.06 },
};

const STRESS_WORDS =
  /\b(stress(ed|ful)?|anxious|anxiety|overwhelm(ed|ing)?|panic(king)?|tense|pressure|nervous|worried|tension|ghabra\w*|pareshan)\b|तनाव|घबरा|परेशान/i;
const SAD_WORDS =
  /\b(sad|down|lonely|alone|cry(ing)?|cried|hurt|upset|low|hopeless|empty|tired of|miss (him|her|them)|udaas|udas|dukhi|akela)\b|उदास|दुखी|अकेला/i;
const HAPPY_WORDS =
  /\b(happy|excited|great news|good news|amazing|awesome|glad|proud|yay|wonderful|khush|mazaa|maza)\b|खुश|मज़ा/i;

/**
 * Picks the tone from what the person just said (most current), otherwise from today's check-in.
 * Stress is checked before sadness, and both before happiness, so a mixed message is met gently.
 */
export function voiceTone(today: MoodEntry | null, lastUserText = ''): VoiceTone {
  if (STRESS_WORDS.test(lastUserText)) return TONES.slow;
  if (SAD_WORDS.test(lastUserText)) return TONES.soft;
  if (HAPPY_WORDS.test(lastUserText)) return TONES.bright;
  if (today) {
    if (today.stress === 3) return TONES.slow;
    if (today.moodScore <= 2) return TONES.soft;
    if (today.moodScore >= 4 && today.stress !== 2) return TONES.bright;
  }
  return TONES.calm;
}

/** Speech language for the user's preferred language (India-first). */
const LANGUAGE_CODES: Record<string, string> = {
  English: 'en-IN',
  Hinglish: 'en-IN', // Hinglish is usually typed and spoken with Latin script
  Hindi: 'hi-IN',
  Bengali: 'bn-IN',
  Gujarati: 'gu-IN',
  Kannada: 'kn-IN',
  Malayalam: 'ml-IN',
  Marathi: 'mr-IN',
  Punjabi: 'pa-IN',
  Tamil: 'ta-IN',
  Telugu: 'te-IN',
  Urdu: 'ur-IN',
};
export const speechLanguage = (preferred: string | undefined) => LANGUAGE_CODES[preferred ?? ''] ?? 'en-IN';

/**
 * Recognition language for dictation and voice chat (Phase 14). Telugu recognition writes Telugu
 * script, so people who prefer Tenglish or English are heard in Indian English, which keeps
 * Tenglish words in Latin letters.
 */
export function listeningLanguage(scriptPref: string | undefined, preferred: string | undefined): string {
  if (scriptPref === 'telugu') return 'te-IN';
  if (scriptPref === 'tenglish' || scriptPref === 'english') return 'en-IN';
  return speechLanguage(preferred);
}

/** Speaks Telugu script with a Telugu voice; Tenglish and English with an Indian English voice. */
export function voiceForText(text: string, fallback: string): string {
  return /[\u0C00-\u0C7F]/.test(text) ? 'te-IN' : fallback === 'te-IN' ? 'en-IN' : fallback;
}

/** Makes a reply pleasant to hear: no markdown symbols, emoji, links or bullet marks. */
export function forSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, 'the link on screen')
    .replace(/[*_#`>~|]/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits text that is still arriving into sentences that are ready to speak, and the rest.
 * A sentence is ready once it ends in . ! ? or the Hindi danda and is followed by a space.
 */
export function takeSentences(buffer: string): { ready: string[]; rest: string } {
  const ready: string[] = [];
  let rest = buffer;
  const re = /^[\s\S]*?[.!?।](?=\s)/;
  for (;;) {
    const m = rest.match(re);
    if (!m) break;
    const sentence = m[0].trim();
    if (sentence) ready.push(sentence);
    rest = rest.slice(m[0].length);
  }
  return { ready, rest };
}
