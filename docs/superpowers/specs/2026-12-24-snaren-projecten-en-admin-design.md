# Snaren, projectindeling en admin

Goedgekeurd op 2026-12-24. Stap 2 t/m 4; stap 1 staat in `2026-12-24-voorkant-reparaties-en-sneeuw-design.md`.

## Login

De logincontrole voor alles onder `/admin` zit op één plek: `src/hooks.server.ts`.

## Snaren in de hero

- Vijf dunne warmgrijze lijnen onder de tekst, als een notenbalk. Altijd aanwezig; sneeuw valt ervoor.
- De muis trekt een snaar mee en laat hem na 22px los, waarna hij uittrilt.
- Zonder muis klinkt er elke paar seconden zacht een snaar, zodat er ook op mobiel iets beweegt.
- Minder beweging ingesteld: stilstaande rechte lijnen.
- Gekozen voor een gedempte veer per snaar. Een volledige golfsimulatie viel af: meer rekenwerk,
  nauwelijks zichtbaar verschil.

## Projecten

- Mobiel: het beeld steekt om en om 15% links en rechts uit het scherm en schuift licht mee met scrollen.
- Desktop: drie afwisselende beeldbreedtes.

## Admin

- Eigen kop met tabs Home, Projects en Writings. Geen sitemenu en geen zwevende knop.
- Home is één formulier met één opslaanknop. Opslaan herlaadt de pagina niet.
- Alle formulieren melden niet-opgeslagen werk en houden je invoer vast als opslaan mislukt.
- Projecten zijn te slepen (muis, touch, pijltjestoetsen). De volgorde staat in `Project.position`;
  de migratie neemt de huidige volgorde over. Nieuwe projecten komen achteraan.
