/**
 * Website only. Tells the browser where a font's letters are, split by script, so it downloads only what a
 * page shows. Text appears at once in a system font and changes over when the letters arrive.
 */
const INDIC = 'U+0900-097F, U+0C00-0C7F, U+25CC';
const LATIN = 'U+0000-08FF, U+0980-0BFF, U+0C80-25CB, U+25CD-FFFF';

export function addFont(family: string, latin: string, indic: string, weight = 400) {
  if (typeof document === 'undefined') return;
  for (const [file, unicodeRange] of [[latin, LATIN], [indic, INDIC]]) {
    document.fonts.add(new FontFace(family, `url("${file}") format("woff2")`, { unicodeRange, weight: String(weight), display: 'swap' }));
  }
}
