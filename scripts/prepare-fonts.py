"""Makes assets/fonts from the Google Fonts originals (SIL Open Font License 1.1).

Run only when changing the typefaces:
    pip install fonttools
    python3 scripts/prepare-fonts.py "BalooTammudu2[wght].ttf" Kalam-Regular.ttf

NaVi Round is Baloo Tammudu 2 (Ek Type), used everywhere. NaVi Hand is Kalam (Indian Type Foundry),
used on the website for thoughts nobody says out loud. Changes to the originals: three fixed weights,
slightly larger letters, even space above and below so text sits in the middle of buttons and chat
bubbles, and characters NaVi never shows are left out to save size.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

target = Path(__file__).resolve().parent.parent / 'assets' / 'fonts'
LATIN = [*range(0x20, 0x250), *range(0x2B0, 0x370), *range(0x1E00, 0x1F00), *range(0x2000, 0x2070), *range(0x20A0, 0x20C0), 0x2122, 0x2212, 0x25CC, 0x964, 0x965]


def make(font, family, style, letters, upm):
    options = subset.Options(layout_features=['*'], name_IDs=['*'], notdef_outline=True, hinting=False)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=LATIN + letters)
    subsetter.subset(font)
    font['head'].unitsPerEm = upm  # fewer units per em makes every letter a little larger
    middle = font['OS/2'].sCapHeight / 2
    ascent, descent = round(middle + 0.75 * upm), round(middle - 0.75 * upm)
    font['hhea'].ascent = font['OS/2'].sTypoAscender = ascent
    font['hhea'].descent = font['OS/2'].sTypoDescender = descent
    font['hhea'].lineGap = font['OS/2'].sTypoLineGap = 0
    file = f'{family}-{style}'
    for record in font['name'].names:
        if record.nameID in (1, 3, 4, 16):
            record.string = family if record.nameID == 16 else f'{family} {style}'
        elif record.nameID in (6, 25):
            record.string = file
    font.save(target / f'{file}.ttf')
    print(file, (target / f'{file}.ttf').stat().st_size)


for style, weight in (('Regular', 440), ('SemiBold', 620), ('Bold', 760)):
    make(instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': weight}), 'NaViRound', style, [*range(0xC00, 0xC80)], 970)
make(TTFont(sys.argv[2]), 'NaViHand', 'Regular', [*range(0x900, 0x980)], 1000)
