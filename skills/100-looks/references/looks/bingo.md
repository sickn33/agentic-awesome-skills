---
version: alpha
name: Bingo
description: A bingo card. Items sit in a square grid around a free space, the number is large in each square, and done is a dauber blot.
colors:
  primary: "#1C2150"
  surface: "#FFF8E6"
  accent: "#C21F32"
  on-accent: "#FFFFFF"
  muted: "#4A4C6C"
  daub: "#F4A6C8"
  daub-ink: "#8C1224"
  hall: "#1F6F68"
  focus: "#FFD23F"
typography:
  headline:
    fontFamily: Alfa Slab One
    fontSize: 44px
    fontWeight: 400
    lineHeight: 1
  number:
    fontFamily: Alfa Slab One
    fontSize: 68px
    fontWeight: 400
    lineHeight: 1
  body-md:
    fontFamily: Nunito Sans
    fontSize: 16px
    fontWeight: 800
    lineHeight: 1.3
  label-md:
    fontFamily: Nunito Sans
    fontSize: 13px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  square: 0px
  input: 8px
  card: 18px
  full: 9999px
spacing:
  square-min: 214px
  columns: 3
  side: 330px
  gap: 36px
components:
  card-square:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  square-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    typography: "{typography.number}"
  square-meta:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.label-md}"
  square-daubed:
    backgroundColor: "{colors.daub}"
    textColor: "{colors.daub-ink}"
    typography: "{typography.number}"
  free-space:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-accent}"
    typography: "{typography.headline}"
  card-head:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.headline}"
  hall:
    backgroundColor: "{colors.hall}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label-md}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

The object is the card played in a bingo hall: a heavy red border, a grid of big numbers, a free space in the middle and a fat ink dauber for marking. Each task takes one square. The whole square is the checkbox.

## Colors

**Surface (#FFF8E6)** card, **primary (#1C2150)** rules and text, **accent (#C21F32)** numbers, header band and Add. **Daub (#F4A6C8)** is the translucent pink blot with **daub-ink (#8C1224)** numbers under it. **Muted (#4A4C6C)** for tags. The **hall (#1F6F68)** cloth has a dot pattern. **Focus (#FFD23F)** is the halo around a 3px outline, in primary on the card (14.3 to 1) and in white on the hall (5.9 to 1).

## Typography

**Alfa Slab One** for numbers, the two title balls and the header. **Nunito Sans** heavy for task text and small labels.

## Layout

A 330px side column (title, count, ball rail, form, filters, footer) and the card. Three squares across, two on a phone. The free space takes the middle position through flex order and a filler square closes the grid. The list still grows with more items.

## Shapes

Square cells ruled 3px. Circles for the title balls, the meter balls, the daub spot and the buttons.

## Components

- **Title:** two large balls, red and navy.
- **Meter:** a rail of red balls.
- **Square:** number, text, time, tag, delete; a dashed spot shows where to daub.
- **Done:** a soft pink blot over the number and the text struck.
- **Free space:** solid navy with a star, decoration only.

## Do's and Don'ts

- Do keep the grid ruled and gapless.
- Do let the blot be translucent so the number shows.
- Don't turn squares into separate cards.
- Don't add a tick; the blot is the mark.
