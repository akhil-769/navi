# Generates NaVi app icons from the in-app logo: two soft overlapping circles ("listening").
from PIL import Image, ImageDraw
SS = 4  # supersample for smooth edges
def hexc(h, a=255): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (a,)
SAGE, SAGE_L, BLUE, BLUE_L, CREAM, SAGE_SOFT, FOREST = map(hexc, ['8FB59A', 'C9DECF', '7F9DB8', 'BFD1E2', 'FAF6EE', 'EEF5F0', '1F3A2E'])

def vgrad(w, h, top, bottom):
    g = Image.new('RGBA', (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        g.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(4)))
    return g.resize((w, h))

def circle(size, top, bottom, alpha=255):
    s = size * SS
    m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).ellipse((0, 0, s - 1, s - 1), fill=alpha)
    c = vgrad(s, s, top, bottom); c.putalpha(m)
    return c.resize((size, size), Image.LANCZOS)

def mark(canvas, cx, cy, d, mono=False):
    """Draw the mark centred at (cx, cy); d = big circle diameter. Mark width = 1.35 d."""
    left = int(cx - 1.35 * d / 2); top = int(cy - d / 2)
    small = int(d * 0.72)
    if mono:
        a = circle(d, (255,)*4, (255,)*4); b = circle(small, (255,)*4, (255,)*4)
    else:
        a = circle(d, SAGE, SAGE_L); b = circle(small, BLUE, BLUE_L, alpha=int(255 * 0.88))
    canvas.alpha_composite(a, (left, top))
    canvas.alpha_composite(b, (left + int(d * 0.6), top + int(d * 0.14)))

def bg(size):
    return vgrad(size, size, SAGE_SOFT, CREAM)

# 1. Main icon (iOS / store / fallback): full-bleed background.
icon = bg(1024); mark(icon, 512, 512, 520); icon.convert('RGB').save('assets/icon.png')
# 2. Android adaptive icon: mark kept inside the 66% safe zone of the foreground.
fg = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); mark(fg, 512, 512, 440); fg.save('assets/android-icon-foreground.png')
bg(1024).save('assets/android-icon-background.png')
mono = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); mark(mono, 512, 512, 440, mono=True); mono.save('assets/android-icon-monochrome.png')
# 3. Splash mark (transparent) and favicon.
sp = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); mark(sp, 512, 512, 560); sp.save('assets/splash-icon.png')
fav = bg(192); mark(fav, 96, 96, 100); fav.resize((48, 48), Image.LANCZOS).save('assets/favicon.png')

# Preview: icon, adaptive (circle + squircle masks), monochrome on dark, splash on cream
prev = Image.new('RGBA', (1300, 300), (236, 236, 236, 255))
def masked(img, shape):
    m = Image.new('L', img.size, 0); d = ImageDraw.Draw(m); box = (0, 0, img.size[0] - 1, img.size[1] - 1)
    if shape == 'circle': d.ellipse(box, fill=255)
    else: d.rounded_rectangle(box, radius=230, fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); out.paste(img, (0, 0), m); return out
ad = bg(1024); ad.alpha_composite(fg)
for i, im in enumerate([masked(icon.convert('RGBA'), 'sq'), masked(ad, 'circle'), masked(ad, 'sq')]):
    prev.alpha_composite(im.resize((256, 256), Image.LANCZOS), (20 + i * 270, 22))
dark = Image.new('RGBA', (256, 256), (40, 40, 40, 255)); dark.alpha_composite(mono.resize((256, 256), Image.LANCZOS)); prev.alpha_composite(dark, (830, 22))
spl = Image.new('RGBA', (180, 256), CREAM); spl.alpha_composite(sp.resize((180, 180), Image.LANCZOS), (0, 38)); prev.alpha_composite(spl, (1100, 22))
prev.save('/tmp/claude-0/s/147034547255/scratchpad/icons-new.png')
