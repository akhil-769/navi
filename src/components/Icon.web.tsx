import { Text } from 'react-native';

import { ICON_GLYPHS } from '@/constants/iconGlyphs';
import { colors } from '@/constants/theme';

import file from '../../assets/fonts/web/icons.woff2';

if (typeof document !== 'undefined') {
  document.fonts.add(new FontFace('NaViIcons', `url("${file}") format("woff2")`, { display: 'block' }));
}

/** The same Ionicons as the phone app (Icon.tsx), from a file holding only the icons NaVi uses. */
export function Icon({ name, size = 22, color = colors.ink }: { name: string; size?: number; color?: string }) {
  const glyph = ICON_GLYPHS[name];
  return (
    <Text
      aria-hidden
      selectable={false}
      style={{ fontFamily: 'NaViIcons', fontSize: size, lineHeight: size, width: size, textAlign: 'center', color }}>
      {glyph ? String.fromCodePoint(glyph) : ''}
    </Text>
  );
}
