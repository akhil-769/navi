import { useCallback, useRef, useState } from 'react';

import { toLocalDateKey } from '@/lib/dates';
import { readVoiceState, writeVoiceState } from '@/lib/voiceBaseline';
import {
  baselineOf,
  compareToBaseline,
  extractCues,
  maySuggest,
  suggestionFor,
  suggestionLanguage,
  type CueSample,
  type CueTimeline,
  type Suggestion,
  type SuggestionLanguage,
} from '@/lib/voiceCues';
import { useSession } from '@/providers/SessionProvider';
import type { ChatCheckIn } from '@/services/chat';
import { saveCheckIn, type CheckInMood } from '@/services/checkins';

export interface CheckInChoice {
  mood: CheckInMood;
  note: string;
  /** Save to the person's check-in history. Off unless they switch it on. */
  save: boolean;
}

/**
 * Gentle, user-controlled mood check-in (Phase 14).
 *  - Voice cues are only measured when the person has switched voice check-ins on.
 *  - A clear, consistent change from their own baseline may produce ONE gentle question a day.
 *  - Nothing is decided for them: they pick a mood (or skip), can change it, and choose whether to save.
 *  - The confirmed mood only shapes the current conversation; a suggested mood is never saved or sent.
 */
export function useVoiceCheckIn() {
  const { user, profile } = useSession();
  const userId = user?.id ?? null;
  const enabled = profile?.chatPrefs.voiceCues === true;
  const language: SuggestionLanguage = suggestionLanguage(
    profile?.chatPrefs.scriptPref ?? 'auto',
    profile?.preferredLanguage ?? 'English',
  );
  const session = useRef<CueSample[]>([]);
  const askedThisSession = useRef(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [checkIn, setCheckIn] = useState<ChatCheckIn | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  /** Pass this to listen({ onCues }) only when `enabled` is true. */
  const onCues = useCallback(
    (timeline: CueTimeline) => {
      if (!enabled || !userId) return;
      const sample = extractCues(timeline);
      if (!sample) return; // too short to say anything
      session.current.push(sample);
      void (async () => {
        const state = await readVoiceState(userId);
        const today = toLocalDateKey(new Date());
        const cues = compareToBaseline(session.current, baselineOf(state.samples));
        let ask = state.ask;
        if (
          cues.length &&
          !askedThisSession.current &&
          !sheetOpen &&
          maySuggest(state.ask, today, state.lastCheckIn === today || checkIn !== null)
        ) {
          const s = suggestionFor(cues, language);
          if (s) {
            askedThisSession.current = true;
            setSuggestion(s);
            ask = { ...ask, lastSuggested: today };
          }
        }
        await writeVoiceState(userId, { ...state, samples: [...state.samples, sample], ask });
      })().catch(() => undefined);
    },
    [enabled, userId, sheetOpen, checkIn, language],
  );

  const remember = useCallback(
    async (change: { declined?: boolean; checkedIn?: boolean }) => {
      if (!userId) return;
      const state = await readVoiceState(userId);
      const today = toLocalDateKey(new Date());
      await writeVoiceState(userId, {
        ...state,
        ask: change.declined ? { ...state.ask, lastDeclined: today } : state.ask,
        lastCheckIn: change.checkedIn ? today : state.lastCheckIn,
      });
    },
    [userId],
  );

  /** "Not now": the suggestion goes away and NaVi waits a few days before asking again. */
  const decline = useCallback(() => {
    setSuggestion(null);
    void remember({ declined: true }).catch(() => undefined);
  }, [remember]);

  /** Opens the check-in, from a suggestion or because the person tapped it themselves. */
  const open = useCallback(() => {
    setSuggestion(null);
    setSaveError(null);
    setSheetOpen(true);
  }, []);

  const skip = useCallback(() => {
    setSheetOpen(false);
    void remember({ declined: true }).catch(() => undefined);
  }, [remember]);

  /** Only called when the person presses Confirm. */
  const confirm = useCallback(
    async (choice: CheckInChoice) => {
      setSaveError(null);
      const note = choice.note.trim().slice(0, 120);
      setCheckIn(choice.mood === 'unsaid' ? null : { mood: choice.mood, ...(note ? { note } : {}) });
      setSheetOpen(false);
      void remember({ checkedIn: true }).catch(() => undefined);
      if (choice.save) {
        try {
          await saveCheckIn(choice.mood, note || null);
        } catch {
          setSaveError("Your check-in wasn't saved to history, but I'll still keep it in mind for this chat.");
        }
      }
    },
    [remember],
  );

  return { enabled, language, suggestion, sheetOpen, checkIn, saveError, onCues, decline, open, skip, confirm };
}
