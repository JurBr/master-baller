"""Builds index.html (the web app) from src/game.html and src/camera.js.
Run: python3 build.py"""
import re, base64, os
g = open('src/game.html', encoding='utf-8').read()
c = open('src/camera.js', encoding='utf-8').read()
net = open('src/online.js', encoding='utf-8').read()
auto = open('src/autodarts.js', encoding='utf-8').read()
pwa_head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#16131F">\n'
            '<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n')
sw = ("<script>if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(function(){});}</script>\n")
out = g.replace('<title>Darts Striker Sketch</title>', '<title>Master Baller</title>\n' + pwa_head, 1)
out = out.replace('</body>', '<script>\n' + c + '\n</script>\n<script>\n' + net + '\n</script>\n<script>\n' + auto + '\n</script>\n' + sw + '</body>', 1)
open('index.html', 'w', encoding='utf-8').write(out)
# app icons from the menu logo inside the game
m = re.search(r"MENU_LOGO='data:image/png;base64,([A-Za-z0-9+/=]+)'", g)
if m:
    open('icon-src.png', 'wb').write(base64.b64decode(m.group(1)))
print('index.html', len(out), 'bytes')
