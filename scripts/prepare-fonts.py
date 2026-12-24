"""Rebuilds assets/fonts from the original Anek Telugu files (SIL Open Font License 1.1).

Run only when changing the typeface:
    pip install fonttools
    npm pack @expo-google-fonts/anek-telugu && tar xzf expo-google-fonts-anek-telugu-*.tgz
    python3 scripts/prepare-fonts.py package

Two changes to the originals: the space above and below the letters is rebalanced, so text sits in
the middle of buttons and chat bubbles, and characters NaVi never shows are left out to save size.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ASCENT, DESCENT = 2060, -940  # originals: 1800, -1200 (2000 units per em); same total height

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent.parent / 'assets' / 'fonts'
keep = [*range(0x20, 0x250), *range(0x2B0, 0x370), *range(0x964, 0x966), *range(0xC00, 0xC80), *range(0x1E00, 0x1F00), *range(0x2000, 0x2070), *range(0x20A0, 0x20C0), 0x2122, 0x2212, 0x25CC]

for folder, style in (('400Regular', 'Regular'), ('600SemiBold', 'SemiBold'), ('700Bold', 'Bold')):
    font = TTFont(source / folder / f'AnekTelugu_{folder}.ttf')
    options = subset.Options(layout_features=['*'], name_IDs=['*'], notdef_outline=True, hinting=False)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=keep)
    subsetter.subset(font)
    font['hhea'].ascent = font['OS/2'].sTypoAscender = ASCENT
    font['hhea'].descent = font['OS/2'].sTypoDescender = DESCENT
    for record in font['name'].names:
        if record.nameID in (1, 3, 4, 16):
            record.string = f'Anek NaVi {style}' if record.nameID != 16 else 'Anek NaVi'
        elif record.nameID == 6:
            record.string = f'AnekNaVi-{style}'
    out = target / f'AnekNaVi-{style}.ttf'
    font.save(out)
    print(out.name, out.stat().st_size)
