"""Makes the small font files the website uses, in assets/fonts/web.   python3 scripts/make-web-fonts.py
(pip install fonttools brotli first.)

The phone app carries the full fonts. In a browser each letter counts, so NaVi's typefaces are split by
script (a browser downloads Telugu or Hindi letters only when a page shows some), and the icon font is cut
down to icons named somewhere in src. Run this again after using a new icon; a test checks for it.
"""
import json
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
out = root / 'assets' / 'fonts' / 'web'
out.mkdir(exist_ok=True)
INDIC = [*range(0x900, 0x980), *range(0xC00, 0xC80), 0x25CC]
SHARED = [0x20, 0x200C, 0x200D]


def make(source, name, letters):
    font = TTFont(source)
    s = subset.Subsetter(subset.Options(layout_features=['*'], hinting=False))
    s.populate(unicodes=letters)
    s.subset(font)
    font.flavor = 'woff2'
    font.save(out / f'{name}.woff2')
    print(name, (out / f'{name}.woff2').stat().st_size)


for name in ('NaViRound-Regular', 'NaViRound-SemiBold', 'NaViRound-Bold', 'NaViHand-Regular'):
    source = root / 'assets' / 'fonts' / f'{name}.ttf'
    have = set(TTFont(source).getBestCmap())
    make(source, f'{name}-latin', [c for c in have if c not in INDIC])
    make(source, f'{name}-indic', [c for c in have if c in INDIC + SHARED])

icons = root / 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons'
glyphs = json.loads((icons / 'glyphmaps/Ionicons.json').read_text())
words = set()
for file in [*root.glob('src/**/*.ts'), *root.glob('src/**/*.tsx')]:
    if file.name != 'iconGlyphs.ts':
        words |= set(re.findall(r'''['"]([a-z][a-z0-9-]*)['"]''', file.read_text()))
used = {w: glyphs[w] for w in sorted(words) if w in glyphs}
make(icons / 'Fonts/Ionicons.ttf', 'icons', used.values())
(root / 'src/constants/iconGlyphs.ts').write_text(
    '// Made by scripts/make-web-fonts.py. Do not edit by hand.\nexport const ICON_GLYPHS: Record<string, number> = '
    + '{\n' + ''.join(f"  '{k}': {v},\n" for k, v in used.items()) + '};\n')
print(len(used), 'icons')
