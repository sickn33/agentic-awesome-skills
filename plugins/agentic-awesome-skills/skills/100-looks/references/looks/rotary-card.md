---
version: alpha
name: Rotary Card
description: A rotating desk card file. Every item is a card standing in the file with a stepped index tab, and the header is the card pulled to the front on its rails.
colors:
  primary: "#1F1C18"
  surface: "#F6F0DE"
  surface-used: "#EBE2C8"
  muted: "#585043"
  accent: "#9C2B1F"
  on-dark: "#FFFFFF"
  tray: "#232325"
  guide: "#D9B45C"
  steel: "#C9CCD0"
  desk: "#8A6A4C"
  focus: "#FFCF3D"
typography:
  headline-display:
    fontFamily: Courier Prime
    fontSize: 72px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.03em
  body-md:
    fontFamily: Courier Prime
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  figures:
    fontFamily: Courier Prime
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.3
  label-md:
    fontFamily: Archivo Narrow
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.18em
rounded:
  card: 8px
  front: 14px
  tray: 18px
spacing:
  tab-row: 22px
  front-column: 420px
  gap: 56px
  tab-width: 33%
components:
  front-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.headline-display}"
  file-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  file-card-done:
    backgroundColor: "{colors.surface-used}"
    textColor: "{colors.muted}"
    typography: "{typography.figures}"
  tray:
    backgroundColor: "{colors.tray}"
    textColor: "{colors.on-dark}"
    typography: "{typography.label-md}"
  guide-tab:
    backgroundColor: "{colors.guide}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  guide-tab-pressed:
    backgroundColor: "{colors.surface-used}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  button-primary:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  done-mark:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-dark}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

The object is a desk card file that turns on a rod. Cards are ruled index stock, typed, with a tab on top and two slots cut in the bottom so they clip to the rails. The screen shows one card pulled to the front (title, count, progress) and the rest of the file standing behind it, one card per task.

## Colors

Card stock and black enamel do most of the work. **Primary (#1F1C18)** is typewriter ink. **Surface (#F6F0DE)** is a fresh card and **surface-used (#EBE2C8)** a finished one. **Accent (#9C2B1F)** is the red head rule, the tab underline, the typed cross and the strike line. **Guide (#D9B45C)** colours the filter guide cards. **Tray (#232325)** and **steel (#C9CCD0)** are the holder and its rails. **Muted (#585043)** is for finished text. The desk is brown wood (#8A6A4C) and the focus halo is **#FFCF3D**, around a 3px outline in primary on the index cards (13.1 to 1 or better), on the guide cards (8.6 to 1) and on the desk (3.4 to 1), and in white on the tray (15.7 to 1).

## Typography

**Courier Prime** for everything written on a card: a 72px capital title, 18px bold task names, 16px times. **Archivo Narrow** bold, tracked capitals, for printed things: tab labels, guide cards and buttons.

## Layout

Two columns on a desktop: a 420px front column (card, rails with the add form, filter guide cards, footer) and the file, which takes the rest. Cards stand one behind another with about 22px between them, so each tab is visible. Tabs step left, middle, right and repeat, each a third of the card width. Below 900px there is one column and the time moves under the task text.

## Shapes

Card corners are lightly rounded at the top only. The front card has two square slots cut out of its bottom edge with a CSS mask. The rails are a rounded steel bar with black knobs. A striped edge under the last card shows the thickness of the file.

## Components

- **Front card:** date line, red head rule, blue writing lines, title, count and a ticked progress bar.
- **Rails and add form:** black base with a steel rod; a card coloured input and a steel key.
- **Guide cards (filters):** three rounded tabs; the pressed one is taller and card coloured.
- **File card:** tab holds the tag; the card holds checkbox, text, time and delete.
- **Done:** card turns to used stock, a red typed cross fills the box and the text is struck in red.
- **Empty:** one blank card in the tray.

## Do's and Don'ts

- Do keep every card overlapping the space of the next one's tab.
- Do step the tabs in three positions.
- Don't use a sans face on the card itself.
- Don't add a gradient to card stock.
- Don't use red except for rules, crosses and strikes.
