# Artikel: het poppetje leest mee

Goedgekeurd op 2026-12-27, gekozen uit een schets. De projectpagina volgt apart.

**Waarom:** de homepage heeft snaren en een koorddanser, maar wie een stuk opende, kwam op een gewone
tekstpagina terecht. Lezen blijft de hoofdzaak: er beweegt alleen iets als de lezer beweegt.

## Gedrag

- Onderin staat één snaar. Het poppetje staat waar de lezer is en het gelezen deel licht op.
- Hij loopt alleen tijdens het scrollen. Terugscrollen is een moonwalk.
- Stipjes zijn de tussenkoppen (h2 en h3): knoppen met de koptekst als naam, die naar de kop scrollen.
- Na 9 seconden zonder scrollen gaat hij zitten, na 30 seconden slaapt hij. Scrollen maakt hem wakker.
- De leestijd staat bij de datum. Aan het eind staat hoe lang het echt duurde, met vier varianten naar
  tempo. De tijd loopt alleen als het tabblad zichtbaar is en wordt nergens bewaard of verstuurd.
- Daaronder staat het volgende stuk in de volgorde van de homepage. Na het oudste komt het nieuwste;
  is er geen ander stuk, dan een link naar het begin.

## Aanpak

- Het rekenwerk staat los van de tekencode in `src/lib/reading-companion.ts`, zodat het te testen is.
- Een tussenkop komt bovenin het scherm te staan. In het laatste scherm kan dat niet meer; die koppen
  verdelen de rest van het scrollen, zodat elk stipje een eigen plek houdt en hij er precies op uitkomt.
- De stipjes zijn knoppen en geen `#`-links. Zo komt er niets in de geschiedenis en sluit het kruisje
  het artikel in plaats van een sprong terug te doen.
- Bij doorklikken naar een ander artikel begint alles opnieuw, pas nadat de pagina bovenaan staat.

## Randgevallen

- Stukken die (bijna) niet scrollen: geen snaar en een eigen slotzin.
- Telefoon op zijn kant: geen snaar, die zou een derde van het scherm innemen. De slotzin blijft.
- Minder beweging: hij blijft staan en verspringt met het scrollen; stipjes springen direct.
- Zonder JavaScript: het artikel, de leestijd en het volgende stuk, zonder snaar en slotzin.
