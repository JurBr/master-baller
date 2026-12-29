"""App icon, Play Store icon and splash screen, made from icon-512.png (the launcher icon) and icon-src.png (the menu logo).
Run from the repo root after changing the icon: python3 app/make_icons.py  (needs Pillow and numpy)

The round icon (Jur, 29 Dec): the pitch fills the whole circle on the home screen. The dark frame of icon-512.png is
painted over with the pitch stripes, which run on past the edge, so any mask shape (circle, squircle, square) is filled
with grass and the logo, dart and ball stay inside the safe zone.
Also writes store/play-icon-512.png (Play Store listing) and store/oauth-logo-120.png (Google sign in screen)."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import os

RES = 'android/app/src/main/res'
icon = Image.open('icon-512.png').convert('RGBA')
A = np.array(icon)
logo = Image.open('icon-src.png').convert('RGBA')
BG = (22, 19, 31, 255)                    # #16131F, the game's background
DARK, LIGHT = (40, 124, 66), (49, 138, 76)  # the two grass stripes
X_SAMPLE, Y0, Y1 = 70, 80, 430              # a column inside the pitch, clear of the dartboard and the frame
FIELD = (56, 56, 456, 456, 76)               # a little inside the dark frame: left, top, right, bottom, corner radius
REACH = 236                                  # how far from the centre the logo, dart and ball go (in icon-512 pixels)


def stripe_row(y):
    """Colour of one row of grass, in icon-512 coordinates; continues the stripes above and below the pitch."""
    if Y0 <= y <= Y1:
        return tuple(int(v) for v in A[int(y), X_SAMPLE, :3])
    k = int(np.floor((y - 94) / 54))
    return LIGHT if k % 2 == 0 else DARK


def pitch(size, scale):
    """Square image of `size` px: the pitch with the icon drawn `scale` times as large, centred."""
    out = Image.new('RGBA', (size, size))
    rows = np.zeros((size, 3), np.uint8)
    for v in range(size):
        rows[v] = stripe_row((v - size / 2) / scale + 256)
    out = Image.fromarray(np.repeat(rows[:, None, :], size, axis=1), 'RGB').convert('RGBA')
    mask = Image.new('L', (512, 512), 0)
    l, t, r, b, rad = FIELD
    ImageDraw.Draw(mask).rounded_rectangle((l, t, r, b), radius=rad, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2))   # soft edge, so the old pitch and the new grass meet without a line
    field = icon.copy()
    field.putalpha(mask)
    s = round(512 * scale)
    field = field.resize((s, s), Image.LANCZOS)
    out.alpha_composite(field, ((size - s) // 2, (size - s) // 2))
    return out


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, k in DENS.items():
    # adaptive icon: 108 dp layer; everything that matters within the 66 dp safe circle, grass up to the edge
    size = round(108 * k)
    scale = (33 * k) / REACH
    save(pitch(size, scale), f'{RES}/mipmap-{d}/ic_launcher_foreground.png')
    # Android 7: a square icon and a round one, the grass filling both
    s = round(48 * k)
    sq = pitch(s, (s / 2 * .97) / REACH)
    save(sq, f'{RES}/mipmap-{d}/ic_launcher.png')
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    rnd = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    rnd.paste(pitch(s, (s / 2 * .98) / REACH), (0, 0), m.resize((s, s), Image.LANCZOS))
    save(rnd, f'{RES}/mipmap-{d}/ic_launcher_round.png')

open(f'{RES}/values/ic_launcher_background.xml', 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#287C42</color>\n</resources>\n')

# Play Store icon: a full square, Google rounds the corners itself; Google sign in logo: 120 x 120
os.makedirs('store', exist_ok=True)
play = pitch(512, 236 / REACH * .92)
play.convert('RGB').save('store/play-icon-512.png')
play.resize((120, 120), Image.LANCZOS).convert('RGB').save('store/oauth-logo-120.png')

# splash: the menu logo in the middle of the dark background, every size Capacitor made
for folder in sorted(os.listdir(RES)):
    p = f'{RES}/{folder}/splash.png'
    if not (folder.startswith('drawable') and os.path.exists(p)):
        continue
    w, h = Image.open(p).size
    img = Image.new('RGBA', (w, h), BG)
    side = round(min(w, h) * .55)
    lg = logo.resize((side, side), Image.LANCZOS)
    img.alpha_composite(lg, ((w - side) // 2, (h - side) // 2))
    img.convert('RGB').save(p)
print('icons, Play Store icon and splash screens written')
