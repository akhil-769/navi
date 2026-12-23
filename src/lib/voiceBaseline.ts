import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_BASELINE_SAMPLES, type AskState, type CueSample } from '@/lib/voiceCues';

/**
 * The person's usual voice numbers (speed, volume, pauses, rhythm), kept ONLY on this phone,
 * only while they have voice check-ins switched on. No audio and no words are stored here.
 * Cleared when they switch voice check-ins off, reset the baseline, or sign out.
 */
export interface VoiceState {
  samples: CueSample[];
  ask: AskState;
  /** Date key of the last confirmed check-in, so NaVi does not ask again that day. */
  lastCheckIn?: string;
}

const keyFor = (userId: string) => `navi.voice.v1.${userId}`;
const EMPTY: VoiceState = { samples: [], ask: {} };

export async function readVoiceState(userId: string): Promise<VoiceState> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as VoiceState) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

export async function writeVoiceState(userId: string, state: VoiceState): Promise<void> {
  const trimmed = { ...state, samples: state.samples.slice(-MAX_BASELINE_SAMPLES) };
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(trimmed));
}

export async function clearVoiceState(userId: string): Promise<void> {
  await AsyncStorage.removeItem(keyFor(userId));
}
