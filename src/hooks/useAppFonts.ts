import { FontDisplay, useFonts } from 'expo-font';
import { Platform } from 'react-native';

import { fonts } from '@/constants/theme';

import regular from '../../assets/fonts/NaViRound-Regular.ttf';
import semibold from '../../assets/fonts/NaViRound-SemiBold.ttf';
import bold from '../../assets/fonts/NaViRound-Bold.ttf';

/**
 * Loads the app's typeface. Returns true when the app may be drawn: in a browser at once (text shows
 * in the system font and switches over), on a phone as soon as the bundled font is ready. If loading
 * fails, the system font is used rather than keeping the person waiting.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    [fonts.regular]: { uri: regular, weight: 400, display: FontDisplay.SWAP },
    [fonts.semibold]: { uri: semibold, weight: 600, display: FontDisplay.SWAP },
    [fonts.bold]: { uri: bold, weight: 700, display: FontDisplay.SWAP },
  });
  return Platform.OS === 'web' || loaded || !!error;
}
