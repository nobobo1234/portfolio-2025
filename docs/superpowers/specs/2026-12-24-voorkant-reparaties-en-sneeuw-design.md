# Voorkant: reparaties en sneeuw in de hero

Goedgekeurd op 2026-12-24. Stap 1 van 4; de snaren-animatie, de projectindeling en de admin volgen apart.

**Waarom:** de site moet verzorgder overkomen zonder het minimalistische en eigen karakter te verliezen.

## Wat er verandert

| Onderdeel | Gedrag |
| --- | --- |
| Navigatiebalk | Loopt op elk scherm van rand tot rand. Doorzichtig op de homepage, zodat sneeuw erachter valt. |
| Donkere vlakken | Achtergrond over de volle breedte, tekst blijft in de kolom van 120rem. Ook op blogpagina's. |
| Lijn onder "about" | Begint links en eindigt rechts op elke breedte. |
| Kruisje | Staat ook goed bij direct openen. Zonder vorige pagina op de site gaat het naar de homepage. |
| Projecttitels | Krimpen bij lange woorden in plaats van midden in een woord te breken. |
| Screenshots | Dunne, zachte rand zodat lichte beelden niet wegvallen. |
| Sneeuw | Alleen in de hero, 1 december t/m 6 januari. Warmgrijs. Waait weg van een bewegende muis. |

## Aanpak

- **Gekozen: gewoon canvas.** p5.js viel af omdat het te zwaar is voor dit effect; losse DOM-elementen
  met GSAP omdat honderd bewegende elementen trager zijn dan een canvas.
- De natuurkunde staat los van de tekencode (`src/lib/snow.ts`), zodat die te testen is.
- De CSP blokkeert `style`-attributen uit server-HTML. Vormgeving loopt daarom via classes en
  CSS-variabelen in stylesheets, nooit via inline styles.

## Randgevallen

- Minder beweging ingesteld: een stilstaand sneeuwbeeld.
- Hero uit beeld of tabblad op de achtergrond: de animatie staat stil.
- Na lang wegblijven maken vlokken geen sprong (tijdstap is begrensd).
- Woorden die zelfs klein niet passen, mogen nog steeds afbreken.

## Buiten bereik

Admin, het half uit beeld steken van screenshots, de snaren-animatie.
