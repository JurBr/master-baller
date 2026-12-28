"""Builds index.html (the web app) from src/game.html, src/camera.js, src/online.js, src/autodarts.js, src/city.js, src/city.css, src/wide.css, src/globe.html and src/pool.html.
Run: python3 build.py"""
import re, base64, os
g = open('src/game.html', encoding='utf-8').read()
c = open('src/camera.js', encoding='utf-8').read()
net = open('src/online.js', encoding='utf-8').read()
auto = open('src/autodarts.js', encoding='utf-8').read()
city = open('src/city.js', encoding='utf-8').read()
pwa_head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#16131F">\n'
            '<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n')
sw = ("<script>if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(function(){});}</script>\n")
# the city screen, then the layout for laptops and tablets, go after the phone styles
g = g.replace('</style>\n</head>', '</style>\n<style>\n' + open('src/city.css', encoding='utf-8').read() + '</style>\n<style>\n' + open('src/wide.css', encoding='utf-8').read() + '</style>\n</head>', 1)
out = g.replace('<title>Darts Striker Sketch</title>', '<title>Master Baller</title>\n' + pwa_head, 1)
# Around the Globe (src/globe.html) runs in a frame inside the club complex; it gets the same embedded pixel font
import json
font = '\n'.join(re.findall(r"@font-face\{font-family:'Press Start 2P'[^}]*\}", g))
globe = open('src/globe.html', encoding='utf-8').read().replace('/*FONT*/', font, 1)
globe_js = 'window.GLOBE_HTML=' + json.dumps(globe).replace('</', '<\\/') + ';'
# Dart Pool (src/pool.html), the pool table in The Back Stage, works the same way
pool = open('src/pool.html', encoding='utf-8').read().replace('/*FONT*/', font, 1)
globe_js += '\nwindow.POOL_HTML=' + json.dumps(pool).replace('</', '<\\/') + ';'
out = out.replace('</body>', '<script>\n' + globe_js + '\n</script>\n</body>', 1)
out = out.replace('</body>', '<script>\n' + city + '\n</script>\n<script>\n' + c + '\n</script>\n<script>\n' + net + '\n</script>\n<script>\n' + auto + '\n</script>\n' + sw + '</body>', 1)
open('index.html', 'w', encoding='utf-8').write(out)
# app icons from the menu logo inside the game
m = re.search(r"MENU_LOGO='data:image/png;base64,([A-Za-z0-9+/=]+)'", g)
if m:
    open('icon-src.png', 'wb').write(base64.b64decode(m.group(1)))
print('index.html', len(out), 'bytes')
