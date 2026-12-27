# Snaren, projectindeling en admin

Goedgekeurd op 2026-12-24. Stap 2 t/m 4; stap 1 staat in `2026-12-24-voorkant-reparaties-en-sneeuw-design.md`.

## Login

De logincontrole voor alles onder `/admin` zit op één plek: `src/hooks.server.ts`.

## Snaren in de hero

- Vijf dunne warmgrijze lijnen onder de tekst, als een notenbalk. Altijd aanwezig; sneeuw valt ervoor.
- De muis trekt een snaar mee en laat hem na 22px los, waarna hij uittrilt.
- De snaren klinken één keer bij het laden en daarna alleen door de bezoeker of het poppetje.
- Tikken op een snaar laat hem trillen, zodat ze ook zonder muis te bespelen zijn.
- Op de bovenste snaar loopt een klein poppetje als koorddanser. De snaar buigt door onder zijn gewicht.
  Het springt als je erop klikt of als de snaar losschiet, en blijft bewust op deze ene plek.
- Minder beweging ingesteld: stilstaande lijnen met een stilstaand poppetje.
- Gekozen voor een gedempte veer per snaar. Een volledige golfsimulatie viel af: meer rekenwerk,
  nauwelijks zichtbaar verschil.

## Projecten

Richting B, gekozen uit drie schetsen. Een kleurvlak per project viel af (te gewoon), een setlist met
alleen titels ook (het werk is dan minder te zien).

- Het beeld loopt om en om rechts en links van het scherm af, op desktop en mobiel.
- De titel hapt een hoek uit het beeld en rust op een snaar over de volle breedte.
- De snaar trilt bij het in beeld komen en als de muis over het project gaat.
- Het hele project is klikbaar.
- Op mobiel wordt het beeld bijgesneden. `Project.bannerFocus` bepaalt welke kant zichtbaar blijft.

- De beste projecten staan groot, de rest als "b-sides" in een korte lijst op snaren. Het beeld komt
  achter de snaar omhoog bij hover, en zonder muis tijdens het scrollen. `Project.featured` bepaalt
  de groep; de migratie houdt de eerste drie zichtbare projecten groot.
- Filters vielen af: pas nuttig vanaf ongeveer twaalf projecten. Twee op een rij ook: te gewoon.

## Sneeuw op de bovenste snaar

- Vlokken blijven liggen en laten de snaar doorbuigen. In het seizoen ligt er bij binnenkomst al een laag.
- Het poppetje loopt een spoor vrij; de muis veegt schoon waar hij langsgaat. Een aangeslagen snaar
  schudt de sneeuw eraf, harder aanslaan schudt meer af. Losse sneeuw valt zichtbaar naar beneden.

## Vuurwerk met oud en nieuw

- Op 31 december en 1 januari, op de dag van de bezoeker. Buiten die dagen wordt er niets getekend.
- Elke snaar die de bezoeker aanslaat, schiet daar een pijl af. Bij de knal springt het poppetje.
  Het openingsakkoord schiet niets af.
- Alle vijf snaren in één haal geven een grote pijl met het nieuwe jaartal. Op een touchscreen, waar
  zo'n haal de pagina scrolt, gebeurt dat na vijf tikken. Daarna is er zeven seconden pauze.
- De knallen en het jaartal blijven boven de tekst. Wat erachter langs vliegt, is bijna onzichtbaar.
- Minder beweging ingesteld: geen vuurwerk.
- `src/lib/today.ts` bepaalt de dag voor alles wat met seizoenen te maken heeft, ook de sneeuw. Met
  `?day=12-31` (maand-dag) in het adres is elke dag vooraf te bekijken.

## Writings

- Onder elke titel een snaar die zo lang is als het stuk, ten opzichte van het langste. Korte snaren
  trillen sneller. De lengte gaat via CSSOM, omdat de CSP inline styles uit server-HTML blokkeert.

## Contact

- Het woord "you" in de titel is een invulveld. Elke letter slaat de snaar aan en een naam geeft altijd
  dezelfde golfvorm. De naam wordt het onderwerp van de mail en wordt nergens opgeslagen of verstuurd.
- Het poppetje zit aan het eind van de snaar en zwaait. Geluid staat standaard uit.
- Minder beweging ingesteld: de golfvorm verschijnt zonder animatie.

## Admin

- Eigen kop met tabs Home, Projects en Writings. Geen sitemenu en geen zwevende knop.
- Home is één formulier met één opslaanknop. Opslaan herlaadt de pagina niet.
- Alle formulieren melden niet-opgeslagen werk en houden je invoer vast als opslaan mislukt.
- Projecten zijn te slepen (muis, touch, pijltjestoetsen). De volgorde staat in `Project.position`;
  de migratie neemt de huidige volgorde over. Nieuwe projecten komen achteraan.
