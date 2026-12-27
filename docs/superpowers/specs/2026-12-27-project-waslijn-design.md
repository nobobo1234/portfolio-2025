# Projectpagina: de screenshot aan de waslijn

Goedgekeurd op 2026-12-27, gekozen uit een schets. Hoort bij `2026-12-24-snaren-projecten-en-admin-design.md`.

**Waarom:** de projectpagina was een sterk bijgesneden beeld met een standaardraster eronder. Ze moet
net zo eigen zijn als de homepage, zonder drukker te worden.

## De waslijn

- De screenshot hangt met twee knijpers aan een snaar over de volle breedte. De snaar buigt door onder
  het gewicht. Bij het laden hangt alles stil; alleen de bezoeker brengt iets in beweging.
- Trekken met muis of vinger laat het beeld slingeren en uitdempen. Een klik zonder trekken doet niets.
- Te hard trekken of op een knijper tikken laat die knijper losschieten. Het beeld hangt dan scheef.
- Het poppetje zit op de snaar, komt met een nieuwe knijper, hangt het beeld recht en gaat weer zitten.
- Zijn beide knijpers los, dan landt het beeld op de titel. Daar blijft het liggen tot het poppetje
  eerst de ene en dan de andere kant heeft opgehangen. Het beeld valt dus nooit weg.
- Verticaal scrollen met een vinger op het beeld blijft werken (`touch-action: pan-y`).

## Beeld

- Houdt zijn eigen verhouding, met een maximale en een minimale hoogte. Zo blijft de titel dichtbij bij
  een heel hoge screenshot en wordt een heel brede geen streep. `Project.bannerFocus` bepaalt welke kant
  zichtbaar blijft; bij hoge beelden is dat de bovenkant.

## Projectgegevens

- Zinnen zoals op een platenhoes: "Made for … in 2025.", "Noah on design and development.",
  "Played on SvelteKit, Prisma and Sharp."
- Lege velden en streepjes laten hun zin weg. "Self-initiated" wordt "Made for fun". Een periode wordt
  "from 2023 to 2025".
- Links zijn tekst. Een adres dat geen webadres is, wordt geen link.

## Aanpak

- `src/lib/clothesline.ts` rekent, los van het tekenen: per hoek van het beeld een gedempte veer, en een
  paar taken voor het poppetje. `src/lib/liner-notes.ts` maakt de zinnen. Beide hebben tests.
- Het beeld is een gewone `img` in de normale opmaak. JavaScript verplaatst het alleen, via de CSSOM.
  Zonder JavaScript staat het dus gewoon op zijn plek.
- Minder beweging ingesteld: alles hangt stil en vast.
