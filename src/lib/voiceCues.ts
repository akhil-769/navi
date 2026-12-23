/**
 * Simple voice cues for the gentle mood check-in (Phase 14).
 *
 * NaVi never records or keeps audio. While the phone's speech recogniser is listening, it only
 * notes WHEN words arrive and (on phones) the input VOLUME level. From that it works out four
 * plain numbers per utterance: speaking speed, volume, pauses and rhythm.
 *
 * These numbers say nothing reliable about feelings. They are only compared with the same
 * person's own usual numbers (their baseline, kept on their phone, with their consent), and a
 * clear, consistent difference only lets NaVi ASK whether they would like to check in.
 * Louder does not mean angry and slower does not mean sad; unclear cues mean no suggestion.
 */

export interface CueTimeline {
  /** When the recogniser heard speech begin (ms). */
  speechStart: number | null;
  /** Each partial or final result: when it arrived and how many words it had so far. */
  results: { t: number; words: number }[];
  /** Input volume samples, -2…10 (phones only; empty on the web). */
  volumes: number[];
  /** Word timings from the recogniser when available (Android 14+ on-device). */
  segments?: { startTimeMillis: number; endTimeMillis: number }[];
}

export interface CueSample {
  words: number;
  durationMs: number;
  wordsPerMinute: number;
  /** Median audible volume, or null when the device gives no volume. */
  volume: number | null;
  longestPauseMs: number;
  pauses: number;
  /** How uneven the gaps between words are (coefficient of variation). */
  rhythm: number;
}

const MIN_WORDS = 4;
const MIN_DURATION_MS = 1500;
const PAUSE_FROM_SEGMENTS_MS = 600;
const PAUSE_FROM_RESULTS_MS = 1500;

export const countWords = (text: string) => (text.trim().match(/\S+/g) ?? []).length;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Turns one utterance's timeline into cue numbers, or null when it is too short to say anything. */
export function extractCues(tl: CueTimeline): CueSample | null {
  const results = tl.results.filter((r) => r.words > 0);
  if (!results.length) return null;
  const words = results[results.length - 1].words;
  const start = tl.speechStart ?? results[0].t;
  const end = results[results.length - 1].t;
  const durationMs = end - start;
  if (words < MIN_WORDS || durationMs < MIN_DURATION_MS) return null;

  // Gaps between words: exact from word timings when available, otherwise from when results arrived.
  let gaps: number[] = [];
  let pauseAt = PAUSE_FROM_RESULTS_MS;
  if (tl.segments && tl.segments.length >= 3) {
    const seg = [...tl.segments].sort((a, b) => a.startTimeMillis - b.startTimeMillis);
    for (let i = 1; i < seg.length; i++) gaps.push(Math.max(0, seg[i].startTimeMillis - seg[i - 1].endTimeMillis));
    pauseAt = PAUSE_FROM_SEGMENTS_MS;
  } else {
    let last = { t: start, words: 0 };
    for (const r of results) {
      if (r.words > last.words) {
        gaps.push(r.t - last.t);
        last = r;
      }
    }
  }
  gaps = gaps.filter((g) => Number.isFinite(g));
  const mean = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
  const sd = gaps.length ? Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length) : 0;
  const audible = tl.volumes.filter((v) => v > 0);

  return {
    words,
    durationMs,
    wordsPerMinute: Math.round((words / durationMs) * 60000),
    volume: audible.length >= 5 ? Math.round(median(audible) * 10) / 10 : null,
    longestPauseMs: gaps.length ? Math.max(...gaps) : 0,
    pauses: gaps.filter((g) => g >= pauseAt).length,
    rhythm: mean > 0 ? Math.round((sd / mean) * 100) / 100 : 0,
  };
}

export interface Baseline {
  wordsPerMinute: number;
  volume: number | null;
  longestPauseMs: number;
  pauses: number;
  rhythm: number;
  samples: number;
}

/** Enough samples before any comparison is made. */
export const MIN_BASELINE_SAMPLES = 5;
export const MAX_BASELINE_SAMPLES = 30;

export function baselineOf(samples: CueSample[]): Baseline | null {
  if (samples.length < MIN_BASELINE_SAMPLES) return null;
  const vols = samples.map((s) => s.volume).filter((v): v is number => v !== null);
  return {
    wordsPerMinute: median(samples.map((s) => s.wordsPerMinute)),
    volume: vols.length >= MIN_BASELINE_SAMPLES ? median(vols) : null,
    longestPauseMs: median(samples.map((s) => s.longestPauseMs)),
    pauses: median(samples.map((s) => s.pauses)),
    rhythm: median(samples.map((s) => s.rhythm)),
    samples: samples.length,
  };
}

export type Cue = 'quieter' | 'louder' | 'slower' | 'faster' | 'pausing' | 'uneven';

/**
 * Cues that are clearly and consistently different from this person's usual, judged over at
 * least two utterances in this session. Contradictory or borderline cues give an empty list.
 */
export function compareToBaseline(session: CueSample[], base: Baseline | null): Cue[] {
  if (!base || session.length < 2) return [];
  const recent = session.slice(-3);
  const all = (test: (s: CueSample) => boolean) => recent.every(test);
  const cues: Cue[] = [];
  if (all((s) => s.wordsPerMinute <= base.wordsPerMinute * 0.75)) cues.push('slower');
  if (all((s) => s.wordsPerMinute >= base.wordsPerMinute * 1.35)) cues.push('faster');
  if (base.volume !== null && all((s) => s.volume !== null && s.volume <= base.volume! - 1.5)) cues.push('quieter');
  if (base.volume !== null && all((s) => s.volume !== null && s.volume >= base.volume! + 2)) cues.push('louder');
  if (all((s) => s.longestPauseMs >= Math.max(2500, base.longestPauseMs * 2) || s.pauses >= base.pauses + 3)) cues.push('pausing');
  if (all((s) => s.rhythm >= Math.max(0.8, base.rhythm * 1.8))) cues.push('uneven');
  // Contradictions mean the cues are unclear: suggest nothing.
  if ((cues.includes('slower') && cues.includes('faster')) || (cues.includes('quieter') && cues.includes('louder'))) return [];
  return cues;
}

// ---------------------------------------------------------------------------- how often to ask

export interface AskState {
  /** Date key (YYYY-MM-DD) of the last time NaVi suggested a check-in. */
  lastSuggested?: string;
  /** Date key of the last time the person said no or skipped. */
  lastDeclined?: string;
}

const DECLINE_PAUSE_DAYS = 3;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/** At most one suggestion a day, none for a few days after a "no", none if they already checked in today. */
export function maySuggest(state: AskState, today: string, checkedInToday: boolean): boolean {
  if (checkedInToday) return false;
  if (state.lastSuggested === today) return false;
  if (state.lastDeclined && daysBetween(state.lastDeclined, today) < DECLINE_PAUSE_DAYS) return false;
  return true;
}

// ---------------------------------------------------------------------------- what NaVi says

export type SuggestionLanguage = 'english' | 'tenglish' | 'telugu';

const LINES: Record<SuggestionLanguage, { quieter: string; slower: string; general: string; noPressure: string }> = {
  english: {
    quieter: 'You sound a little quieter today. Everything okay?',
    slower: 'You seem to be speaking a bit slower today. Feeling tired?',
    general: 'Want to do a quick mood check-in?',
    noPressure: 'No pressure. We can just talk too.',
  },
  tenglish: {
    quieter: 'Eeroju konchem silent ga unnav enti? Anni okay na?',
    slower: 'Konchem tired ga unnattu anipistondi. Rest kavala?',
    general: 'Oka small mood check-in cheddama?',
    noPressure: 'Parledu, check-in avasaram ledu. Just matladukundam.',
  },
  telugu: {
    quieter: 'ఈరోజు కొంచెం సైలెంట్‌గా ఉన్నావ్ ఏంటి? అన్నీ ఓకేనా?',
    slower: 'కొంచెం టైర్డ్‌గా ఉన్నట్టు అనిపిస్తోంది. రెస్ట్ కావాలా?',
    general: 'ఒక చిన్న మూడ్ చెక్-ఇన్ చేద్దామా?',
    noPressure: 'పర్లేదు, చెక్-ఇన్ అవసరం లేదు. జస్ట్ మాట్లాడుకుందాం.',
  },
};

export interface Suggestion {
  cue: Cue;
  text: string;
  question: string;
  noPressure: string;
}

/** The gentle question for these cues, or null when there is nothing clear to ask about. */
export function suggestionFor(cues: Cue[], language: SuggestionLanguage): Suggestion | null {
  if (!cues.length) return null;
  const l = LINES[language];
  const cue = cues.includes('quieter') ? 'quieter' : cues.includes('slower') ? 'slower' : cues[0];
  const text = cue === 'quieter' ? l.quieter : cue === 'slower' ? l.slower : l.general;
  return { cue, text, question: cue === 'quieter' || cue === 'slower' ? l.general : '', noPressure: l.noPressure };
}

/** Which language to ask in, from the person's settings. */
export function suggestionLanguage(scriptPref: string, preferredLanguage: string): SuggestionLanguage {
  if (scriptPref === 'telugu') return 'telugu';
  if (scriptPref === 'tenglish') return 'tenglish';
  if (scriptPref === 'english') return 'english';
  return preferredLanguage === 'Telugu' ? 'tenglish' : 'english';
}
