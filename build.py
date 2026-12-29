"""Builds index.html (the web app) from src/game.html, src/camera.js, src/online.js, src/autodarts.js, src/city.js, src/menu.js, src/city.css, src/wide.css, src/globe.html and src/pool.html.
Run: python3 build.py

python3 build.py --app builds the Android app's files into www/ instead (Capacitor copies them into the app):
the same game, but everything it needs is inside the app, so career and 1 vs 1 work without internet.
- fonts from the npm packages in node_modules (no Google Fonts), JSZip from node_modules, Firebase from app/vendor/firebase
- app/app.js and Capacitor's own script in front (share sheet, saving files, Google sign in through Android, back button)
- no service worker
Run npm install once before python3 build.py --app."""
import re, base64, os, sys, json, shutil

APP = '--app' in sys.argv
FONTS_LINK = re.compile(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\n|<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">')
GSTATIC = 'https://www.gstatic.com/firebasejs/13.4.0/'
JSZIP_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'


def read(p):
    return open(p, encoding='utf-8').read()


def for_app(text, what):
    """The app version of one source file: local fonts, local Firebase and JSZip."""
    text = FONTS_LINK.sub(lambda m: '' if 'preconnect' in m.group(0) else '<link rel="stylesheet" href="fonts/fonts.css">', text)
    text = text.replace(GSTATIC, './vendor/firebase/').replace(JSZIP_CDN, 'vendor/jszip.min.js')
    if 'googleapis.com' in text or 'gstatic.com' in text or 'cdnjs.' in text:
        raise SystemExit(what + ' still loads something from the internet; update build.py')
    return text


g = read('src/game.html')
c = read('src/camera.js')
net = read('src/online.js')
auto = read('src/autodarts.js')
city = read('src/city.js')
menu = read('src/menu.js')
globe = read('src/globe.html')
pool = read('src/pool.html')
if APP:
    # no real darts player names in the app on Google Play: the teams keep their made up club names (Jur, 29 Dec)
    g, n_real = re.subn(r'^var REAL=\[.*\);?$', 'var REAL=[];', g, count=1, flags=re.M)
    if n_real != 1:
        raise SystemExit('build.py could not find the REAL player names in src/game.html')
    g, c, net, globe, pool = (for_app(t, w) for t, w in ((g, 'game.html'), (c, 'camera.js'), (net, 'online.js'), (globe, 'globe.html'), (pool, 'pool.html')))

pwa_head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#16131F">\n'
            '<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n')
if APP:
    pwa_head = ('<meta name="theme-color" content="#16131F">\n'
                '<script src="vendor/capacitor.js"></script>\n<script src="app.js"></script>\n')
sw = ("<script>if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(function(){});}</script>\n")
if APP:
    sw = ''
# the city screen, then the layout for laptops and tablets, go after the phone styles
g = g.replace('</style>\n</head>', '</style>\n<style>\n' + read('src/city.css') + '</style>\n<style>\n' + read('src/wide.css') + '</style>\n</head>', 1)
out = g.replace('<title>Darts Striker Sketch</title>', '<title>Master Baller</title>\n' + pwa_head, 1)
# Around the Globe (src/globe.html) runs in a frame inside the club complex; it gets the same embedded pixel font
font = '\n'.join(re.findall(r"@font-face\{font-family:'Press Start 2P'[^}]*\}", g))
globe = globe.replace('/*FONT*/', font, 1)
globe_js = 'window.GLOBE_HTML=' + json.dumps(globe).replace('</', '<\\/') + ';'
# Dart Pool (src/pool.html), the pool table in The Back Stage, works the same way
pool = pool.replace('/*FONT*/', font, 1)
globe_js += '\nwindow.POOL_HTML=' + json.dumps(pool).replace('</', '<\\/') + ';'
out = out.replace('</body>', '<script>\n' + globe_js + '\n</script>\n</body>', 1)
out = out.replace('</body>', '<script>\n' + city + '\n</script>\n<script>\n' + c + '\n</script>\n<script>\n' + net + '\n</script>\n<script>\n' + auto + '\n</script>\n<script>\n' + menu + '\n</script>\n' + sw + '</body>', 1)

if not APP:
    open('index.html', 'w', encoding='utf-8').write(out)
    # app icons from the menu logo inside the game
    m = re.search(r"MENU_LOGO='data:image/png;base64,([A-Za-z0-9+/=]+)'", g)
    if m:
        open('icon-src.png', 'wb').write(base64.b64decode(m.group(1)))
    print('index.html', len(out), 'bytes')
    sys.exit(0)

# ---------- the Android app: www/ ----------
NM = 'node_modules'
if not os.path.isdir(NM):
    raise SystemExit('Run npm install first (the app takes its fonts, JSZip and Capacitor from node_modules).')
shutil.rmtree('www', ignore_errors=True)
os.makedirs('www/vendor', exist_ok=True)
os.makedirs('www/fonts', exist_ok=True)
open('www/index.html', 'w', encoding='utf-8').write(out)
shutil.copy('app/app.js', 'www/app.js')
shutil.copytree('app/vendor/firebase', 'www/vendor/firebase')
shutil.copy(NM + '/@capacitor/core/dist/capacitor.js', 'www/vendor/capacitor.js')
shutil.copy(NM + '/jszip/dist/jszip.min.js', 'www/vendor/jszip.min.js')
shutil.copytree('img', 'www/img')
for f in ('icon-192.png', 'icon-512.png'):
    shutil.copy(f, 'www/' + f)

# fonts: the families the game asks for, latin and latin extended (accents in team and city names), one variable file each
FONTS = [('Inter', 'inter', 'inter'), ('Figtree', 'figtree', 'figtree'),
         ('Big Shoulders Display', 'big-shoulders-display', 'big-shoulders-display')]
css = ['/* Fonts inside the app, so it looks the same without internet. SIL Open Font License, see the npm packages @fontsource-variable/*. */']
for family, pkg, stem in FONTS:
    src_css = read(NM + '/@fontsource-variable/' + pkg + '/index.css')
    for block in re.findall(r'@font-face\s*\{[^}]*\}', src_css):
        fm = re.search(r'url\(\./files/([^)]+)\)', block)
        if not fm or not re.search(r'-(latin|latin-ext)-wght-normal\.woff2$', fm.group(1)):
            continue
        shutil.copy(NM + '/@fontsource-variable/' + pkg + '/files/' + fm.group(1), 'www/fonts/' + fm.group(1))
        block = re.sub(r"font-family:\s*'[^']*'", "font-family: '" + family + "'", block)
        block = block.replace('url(./files/', 'url(')
        css.append(block)
open('www/fonts/fonts.css', 'w', encoding='utf-8').write('\n'.join(css) + '\n')
total = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk('www') for f in fs)
print('www/ for the app:', round(total / 1e6, 1), 'MB,', len(css) - 1, 'font files')
