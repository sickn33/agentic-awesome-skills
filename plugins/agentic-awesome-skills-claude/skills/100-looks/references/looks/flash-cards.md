---
version: alpha
name: Flash Cards
description: A set of revision flash cards with a ring through the corner. Each item is one card with the text written large in the middle.
colors:
  primary: "#1D2540"
  surface: "#FFFDF5"
  known: "#CFE6C4"
  known-ink: "#2F4A33"
  muted: "#3F4A5C"
  accent: "#B02A2A"
  desk: "#35566B"
  on-desk: "#FFFFFF"
  draft: "#FDEEA0"
  progress: "#2F7A3E"
  ring: "#DFE4E8"
  focus: "#FFD54A"
typography:
  headline-display:
    fontFamily: Kalam
    fontSize: 84px
    fontWeight: 700
    lineHeight: 1.05
  question:
    fontFamily: Kalam
    fontSize: 25px
    fontWeight: 700
    lineHeight: 1.3
  body-md:
    fontFamily: Karla
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
  label-md:
    fontFamily: Karla
    fontSize: 13px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  card: 12px
  pill: 22px
  full: 9999px
spacing:
  gap: 24px
  hole: 24px
  card-min: 222px
  columns: 4
components:
  cover-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.headline-display}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.question}"
  card-known:
    backgroundColor: "{colors.known}"
    textColor: "{colors.known-ink}"
    typography: "{typography.question}"
  blank-card:
    backgroundColor: "{colors.draft}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  blank-card-note:
    backgroundColor: "{colors.draft}"
    textColor: "{colors.muted}"
    typography: "{typography.body-md}"
  card-rule:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-desk}"
    typography: "{typography.body-md}"
  filter-pressed:
    backgroundColor: "{colors.on-desk}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-desk}"
    typography: "{typography.label-md}"
  meter:
    backgroundColor: "{colors.progress}"
    textColor: "{colors.on-desk}"
  ring:
    backgroundColor: "{colors.ring}"
    textColor: "{colors.primary}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

The object is the revision card: thick white stock, a red head line, one question in the middle, a punched hole in the top corner and a metal ring through it. The list is a spread of cards on a blue table. Finishing an item is turning that card to the known pile.

## Colors

**Surface (#FFFDF5)** is card stock, **primary (#1D2540)** the pen. **Accent (#B02A2A)** is only the head line. **Known (#CFE6C4)** with **known-ink (#2F4A33)** marks a learned card. **Draft (#FDEEA0)** is the blank yellow card for new items. **Desk (#35566B)** is the table, with **on-desk** white for the controls on it. **Ring (#DFE4E8)** is the metal. **Progress (#2F7A3E)** fills the meter, **muted (#3F4A5C)** is placeholder ink, and **focus (#FFD54A)** is the halo around a 3px outline, in primary on the cards (11.3 to 1 or better) and in white on the desk (7.8 to 1).

## Typography

**Kalam** is the handwriting: 84px title, 25px bold question on each card. **Karla** prints the small things: card number, time, tag and buttons, mostly in tracked capitals.

## Layout

A four column grid. The cover card and the blank card each take two columns, then filters and footer share one line, then the cards, four across. Cards are at least 222px tall with the text centred both ways. Two columns below 1020px and one below 600px. Cards sit a degree or so off square.

## Shapes

12px corners, round punched holes, an open ring drawn as a clipped ellipse that loops through each hole. The cover card has two more card edges showing under it.

## Components

- **Cover card:** date, title, count and a rounded meter, with the large ring.
- **Blank card (add form):** yellow card with one writing line and a dark pill button.
- **Filters:** outlined pills on the desk; the pressed one is filled white.
- **Card:** hole and ring, a round got it mark, card number, question, time, tag and delete.
- **Done:** pale green hatched back, text struck, mark reads got it.
- **Empty:** one white card with a handwritten line.

## Do's and Don'ts

- Do give each item a whole card with the text centred.
- Do keep the hole and ring in the same corner on every card.
- Don't set the question in a print face.
- Don't line the cards up perfectly square.
- Don't use red for anything but the head line.
