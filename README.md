# Master Baller

Een voetbalspel dat je speelt door echte darts te gooien. Carrièremodus, 1 vs 1, en scoren met tikken of met de camera van je telefoon.

## Spelen

Na het aanzetten van GitHub Pages staat het spel op `https://<jouw-gebruikersnaam>.github.io/master-baller/`.
Open dat adres op je telefoon. Via het menu van je browser kun je het als app op je beginscherm zetten (**Add to Home screen**).

## Camera instellen (één telefoon)

1. Zet je telefoon op 40 tot 80 cm van het bord, onder of naast het bord, buiten de werplijn.
2. Open **Camera setup** in het hoofdmenu, of in je carrière onder Settings.
3. Volg de vijf stappen: camera, plaatsing, kalibreren (vier punten op de buitenste dubbelring), licht, testworpen.
4. Kies bij Score input voor **Camera**. Tijdens het spelen zie je het veld; tik **Correct** als de camera een pijl verkeerd leest.

Gecorrigeerde beurten worden bewaard als trainingsfoto's. Onder Settings kun je ze exporteren als zip, om later een slimmer herkenningsmodel te trainen.

## Online 1 vs 1

Kies **Play online** in het hoofdmenu. De een maakt een wedstrijd aan en stuurt de code van vier letters, de ander kiest **Join with a code**. Iedereen gooit op zijn eigen bord, met tikken of de camera. De wedstrijd loopt via Firebase (project `master-baller`).

Testen zonder Firebase kan met twee tabbladen in één browser: zet `?localtest` achter het adres.

## Bestanden

- `index.html`: het complete spel (wordt gemaakt door `build.py`, niet met de hand aanpassen)
- `src/game.html`: het spel
- `src/wide.css`: de indeling voor laptop en tablet (vanaf 700 x 520 pixels); een telefoon merkt hier niets van
- `src/city.js` en `src/city.css`: het thuisscherm, een stad per league met het seizoen als weg; je eigen stadion wordt er in de browser in getekend
- `img/city/`: de dertien steden als plaatje, gemaakt met `python3 art/bake.py` uit de tekeningen in `art/`
- `src/pool.html`: Dart Pool, de pooltafel in The Back Stage (draait in een frame)
- `src/camera.js`: de camerascore (kalibratie, pijlherkenning, correctiescherm, trainingsfoto's)
- `src/online.js`: online 1 vs 1 (wedstrijdcode, beurten doorgeven via Firebase)
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: zodat het spel als app op je telefoon werkt, ook offline

Na een wijziging in `src/`: `python3 build.py`.

## Volgende stap: Android app

Dezelfde bestanden worden de Android app via Capacitor (de webpagina in een app verpakt), met een GitHub Actions workflow die de APK bouwt. Daarvoor is geen Android Studio nodig.

## Autodarts

Speel je met Autodarts, open Master Baller dan op dezelfde computer als Autodarts (in Chrome of Edge) en kies bij **Settings** de score input **Autodarts**. Het spel leest de pijlen via de lokale koppeling van Autodarts (`ws://localhost:3180/api/events`, anders `http://localhost:3180/api/state`). Vraagt Chrome of de site apparaten op je lokale netwerk mag zoeken, kies dan **Allow**. De code staat in `src/autodarts.js`.
