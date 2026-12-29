import { fonts } from '@/constants/theme';
import { addFont } from '@/lib/webFonts';

import boldIndic from '../../assets/fonts/web/NaViRound-Bold-indic.woff2';
import bold from '../../assets/fonts/web/NaViRound-Bold-latin.woff2';
import regularIndic from '../../assets/fonts/web/NaViRound-Regular-indic.woff2';
import regular from '../../assets/fonts/web/NaViRound-Regular-latin.woff2';
import semiboldIndic from '../../assets/fonts/web/NaViRound-SemiBold-indic.woff2';
import semibold from '../../assets/fonts/web/NaViRound-SemiBold-latin.woff2';

addFont(fonts.regular, regular, regularIndic, 400);
addFont(fonts.semibold, semibold, semiboldIndic, 600);
addFont(fonts.bold, bold, boldIndic, 700);

/** On the website the app is drawn straight away; see useAppFonts.ts for the phone app. */
export function useAppFonts(): boolean {
  return true;
}
