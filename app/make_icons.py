"""App icon and splash screen for the Android app, made from icon-512.png (launcher) and icon-src.png (the menu logo).
Run from the repo root after changing the icon: python3 app/make_icons.py  (needs Pillow: pip install pillow)"""
from PIL import Image, ImageDraw
import os

BG = (22, 19, 31, 255)            # #16131F, the game's background
RES = 'android/app/src/main/res'
icon = Image.open('icon-512.png').convert('RGBA')
field = icon.crop((46, 46, 466, 466))   # the green square without the dark edge
logo = Image.open('icon-src.png').convert('RGBA')

DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


for d, k in DENS.items():
    # adaptive icon: 108 dp layer, the field 60 dp wide in the middle so the text stays inside every mask shape
    size = round(108 * k)
    fg = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    f = field.resize((round(60 * k), round(60 * k)), Image.LANCZOS)
    fg.alpha_composite(f, ((size - f.width) // 2, (size - f.height) // 2))
    save(fg, f'{RES}/mipmap-{d}/ic_launcher_foreground.png')
    # older Androids: the square icon and a round one
    s = round(48 * k)
    sq = icon.resize((s, s), Image.LANCZOS)
    save(sq, f'{RES}/mipmap-{d}/ic_launcher.png')
    rnd = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    big = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(big).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    circle = Image.new('RGBA', (s, s), BG)
    inner = field.resize((round(s * .78), round(s * .78)), Image.LANCZOS)
    circle.alpha_composite(inner, ((s - inner.width) // 2, (s - inner.height) // 2))
    rnd.paste(circle, (0, 0), big.resize((s, s), Image.LANCZOS))
    save(rnd, f'{RES}/mipmap-{d}/ic_launcher_round.png')

# the background layer of the adaptive icon is a colour (values/ic_launcher_background.xml)
open(f'{RES}/values/ic_launcher_background.xml', 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#16131F</color>\n</resources>\n')

# splash: the menu logo in the middle of the dark background, every size Capacitor made
for folder in sorted(os.listdir(RES)):
    p = f'{RES}/{folder}/splash.png'
    if not (folder.startswith('drawable') and os.path.exists(p)):
        continue
    w, h = Image.open(p).size
    img = Image.new('RGBA', (w, h), BG)
    side = round(min(w, h) * .55)
    l = logo.resize((side, side), Image.LANCZOS)
    img.alpha_composite(l, ((w - side) // 2, (h - side) // 2))
    img.convert('RGB').save(p)
print('icons and splash screens written')
