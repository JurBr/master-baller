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
- `src/menu.js`: de menuknop linksboven op elk scherm, met de weg terug naar je stad
- `img/city/`: de dertien steden als plaatje, gemaakt met `python3 art/bake.py` uit de tekeningen in `art/`
- `src/pool.html`: Dart Pool, de pooltafel in The Back Stage (draait in een frame)
- `src/camera.js`: de camerascore (kalibratie, pijlherkenning, correctiescherm, trainingsfoto's)
- `src/online.js`: online 1 vs 1 (wedstrijdcode, beurten doorgeven via Firebase)
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: zodat het spel als app op je telefoon werkt, ook offline

Na een wijziging in `src/`: `python3 build.py`.

## Android app

De app is dezelfde game, verpakt met Capacitor. `python3 build.py --app` maakt de map `www/` met alles erin (lettertypes, Firebase, JSZip), zodat carrière en 1 vs 1 zonder internet werken. GitHub Actions (`.github/workflows/android.yml`) bouwt bij elke push naar `android` of `main` de app:

- zonder upload key: een debug APK om op je eigen telefoon te zetten (Actions, de run, Artifacts);
- met upload key (vier secrets, zie hieronder): een APK en een AAB, ondertekend met je upload key. De AAB gaat naar Google Play.

Bestanden voor de app:

- `capacitor.config.json` en `package.json`: Capacitor en de plugins
- `app/app.js`: alleen in de app: deelmenu, zip opslaan, inloggen met Google via Android, terugknop
- `app/vendor/firebase/`: Firebase 13.4.0 in de app zelf (de webversie haalt het van gstatic)
- `app/make_icons.py`: app icoon en opstartscherm uit `icon-512.png` en `icon-src.png`
- `android/`: het Android project (package `com.masterballer.myapp`, targetSdk 36)
- `privacy.html` en `delete-account.html`: privacyverklaring en account verwijderen, nodig voor Google Play
- `store/listing.md`: teksten en formulieren voor Play Console

Zelf bouwen op een computer met Android Studio: `npm install`, `python3 build.py --app`, `npx cap sync android`, `npx cap open android`.

### Upload key (eenmalig)

1. PowerShell: `winget install Microsoft.OpenJDK.21`, daarna PowerShell sluiten en opnieuw openen.
2. `cd $HOME\Documents` en dan `keytool -genkeypair -v -keystore masterballer-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
3. Bewaar `masterballer-upload.jks` en het wachtwoord in je wachtwoordmanager. Nooit in deze repo zetten.
4. `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\Documents\masterballer-upload.jks")) | Set-Clipboard`
5. GitHub, **Settings > Secrets and variables > Actions > New repository secret**: `MB_KEYSTORE_BASE64` (plakken), `MB_KEYSTORE_PASSWORD`, `MB_KEY_ALIAS` (`upload`), `MB_KEY_PASSWORD` (hetzelfde wachtwoord).

### Inloggen met Google in de app

Android logt in met het Google account op de telefoon. Daarvoor heeft het Google Cloud project `master-baller` per sleutel een Android OAuth client nodig (package `com.masterballer.myapp` plus SHA-1): een voor de upload key (de SHA-1 staat in de log van de build) en een voor de Play App Signing key (Play Console, App integrity).

## Autodarts

Speel je met Autodarts, open Master Baller dan op dezelfde computer als Autodarts (in Chrome of Edge) en kies bij **Settings** de score input **Autodarts**. Het spel leest de pijlen via de lokale koppeling van Autodarts (`ws://localhost:3180/api/events`, anders `http://localhost:3180/api/state`). Vraagt Chrome of de site apparaten op je lokale netwerk mag zoeken, kies dan **Allow**. De code staat in `src/autodarts.js`.
