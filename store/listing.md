# Play Store teksten en formulieren (concept, 28 december 2026)

Alles hieronder is een voorstel om te plakken in Play Console. Pas aan wat niet klopt.
Vul overal `CONTACT_EMAIL` in met je publieke developer adres (ook in privacy.html en delete-account.html).

## App details

- App name (max 30): `Master Baller`
- Category: Games, Sports
- Tags: Sports, Football, Darts
- Contact e-mail: CONTACT_EMAIL
- Privacy policy: https://jurbr.github.io/master-baller/privacy.html (werkt zodra de branch android in main zit)

## Short description (max 80 tekens)

English: `Train your darts by playing football: real darts to pass, tackle and score.`

Nederlands: `Train je darts met voetbal: gooi echte pijlen om te passen, tackelen en scoren.`

## Full description (max 4000 tekens)

### English

```
Master Baller turns your darts practice into a football career. Every pass, tackle and shot is a real dart at your own board.

PLAY WITH REAL DARTS
Hit the number your teammate stands in to pass. Win the ball back with a strong visit. Reach the box and finish on a double, past a keeper who gets better the higher you climb.

CAREER MODE
Found your own club, play a trial and climb twelve leagues. Cups, a club complex, training drills and a legend level from 1 to 100. Progress only comes from your darts: nothing you buy makes the board easier.

1 VS 1 ON ONE BOARD
Pick a country each and play a friend on the same board with one phone. Set your own 501 average so different levels still make a close match.

PLAY ONLINE
Each player throws at their own board at home. Share a four letter code and play one match together.

SCORE YOUR WAY
Tap your darts in, let the phone camera read them, or connect Autodarts on your computer.

PLAYS OFFLINE
Career and 1 vs 1 work without internet. Sign in with Google if you want the same career on your phone and laptop.

No ads. No energy system. Just you, your board and three darts.
```

### Nederlands

```
Master Baller maakt van je dartstraining een voetbalcarrière. Elke pass, tackle en elk schot is een echte pijl op je eigen bord.

SPELEN MET ECHTE PIJLEN
Gooi het nummer waar je medespeler staat om te passen. Win de bal terug met een sterke beurt. Kom in de zestien en maak het af op een dubbel, langs een keeper die beter wordt naarmate je hoger komt.

CARRIÈRE
Richt je eigen club op, speel een proeftraining en klim door twaalf divisies. Bekers, een clubcomplex, trainingsoefeningen en een legendeniveau van 1 tot 100. Je komt alleen verder met je darts: niets wat je koopt maakt het bord makkelijker.

1 VS 1 OP ÉÉN BORD
Kies allebei een land en speel tegen een vriend op hetzelfde bord met één telefoon. Stel je eigen 501 gemiddelde in, zodat verschillende niveaus toch een spannende wedstrijd geven.

ONLINE SPELEN
Iedereen gooit thuis op zijn eigen bord. Deel een code van vier letters en speel samen één wedstrijd.

SCOREN ZOALS JIJ WILT
Tik je pijlen in, laat de camera van je telefoon ze lezen, of koppel Autodarts op je computer.

OOK OFFLINE
Carrière en 1 vs 1 werken zonder internet. Log in met Google als je dezelfde carrière op je telefoon en laptop wilt.

Geen advertenties. Geen energiesysteem. Alleen jij, je bord en drie pijlen.
```

## Graphics

- App icon 512 x 512: `icon-512.png`
- Feature graphic 1024 x 500: nog te maken (roze en blauw, arcade stijl, veld)
- Phone screenshots, minimaal 2 (beter 4 tot 6): hoofdmenu, veld met pass, goal view, carrière thuisscherm, camera setup, online lobby

## App content (Policy > App content)

- **Privacy policy:** de link hierboven.
- **Ads:** No, my app does not contain ads.
- **App access:** All functionality is available without special access. (Inloggen met Google is optioneel.)
- **Content rating (IARC vragenlijst):** category Game. Geen geweld, geen gokken met echt geld, geen chat tussen spelers (online 1 vs 1 heeft geen berichten), geen aankopen. Verwacht resultaat: PEGI 3 / Everyone.
- **Target audience:** 13 to 15, 16 to 17 en 18 and over. Niet jonger dan 13 kiezen, anders gelden de Families regels.
- **News app:** No.
- **Government app:** No.
- **Financial features:** none.
- **Health:** none.
- **Advertising ID:** No (de app gebruikt geen advertentie ID; Facebook login staat uit zodat die permissie er niet in komt).

## Data safety (concept)

- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes**
- Which of the following methods of account creation does your app support? **OAuth (Sign in with Google)**
- Delete account URL: https://jurbr.github.io/master-baller/delete-account.html
- Can users request that some of their data is deleted without deleting their account? Niet nodig (No).

| Data type | Collected | Shared | Optional | Purpose |
|---|---|---|---|---|
| Personal info: Name | Yes | No | Yes (alleen bij Google login) | Account management |
| Personal info: Email address | Yes | No | Yes (alleen bij Google login) | Account management |
| Personal info: User IDs | Yes | No | Yes (Google login en online spelen) | App functionality, Account management |
| App activity: Other actions (carrière voortgang) | Yes | No | Yes (alleen bij Google login) | App functionality |

Niet aanvinken: Photos and videos. De camerabeelden en trainingsfoto's blijven op de telefoon; data die alleen op het toestel verwerkt wordt telt volgens Google niet als verzameld.
Let op: kijk bij Firebase ook op de pagina "Data disclosure for Google Play" van Firebase of Authentication nog iets extra noemt (bijvoorbeeld IP adres voor beveiliging).

## Release notes voor testers (Internal testing en Closed testing)

```
<en-US>
First test version of the Android app. Career, 1 vs 1 and online play, tap or camera scoring, and Sign in with Google. Tell us what breaks!
</en-US>
```

## Uitnodiging voor testers (WhatsApp)

```
Hoi! Master Baller komt in de Play Store en Google wil dat eerst minimaal 12 mensen de app 14 dagen testen. Doe je mee?
1. Stuur me het e-mailadres van je Google account (het account op je Android telefoon).
2. Je krijgt van mij een link. Tik op "Become a tester" en installeer de app via de Play Store.
3. Speel de komende twee weken een paar keer: een carrièrewedstrijd, een 1 vs 1 en als het lukt een keer online tegen een andere tester.
4. Belangrijk: blijf aangemeld als tester tot half januari, ook als je even niet speelt.
Feedback, bugs en ideeën mogen hier in de groep. Dank je wel!
```
