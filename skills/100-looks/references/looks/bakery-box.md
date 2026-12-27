---
version: alpha
name: Bakery Box
description: A to-do app as the lid of a white bakery box tied with red and white string. The string divides the lid into the name, the order form and two columns of items.
colors:
  primary: "#bb2230"
  on-primary: "#ffffff"
  surface: "#fdfbf5"
  fold: "#efeadc"
  ink: "#43291c"
  muted: "#6d5445"
  counter: "#bd9268"
  sticker: "#f4c9c4"
typography:
  display:
    fontFamily: Lobster
    fontSize: 92px
    fontWeight: 400
    lineHeight: 1.05
  script:
    fontFamily: Lobster
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.3
  item:
    fontFamily: Quicksand
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: Quicksand
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.3
  label:
    fontFamily: Quicksand
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  box: 6px
  form: 10px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  gutter: 64px
  edge: 32px
components:
  lid:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
    padding: "{spacing.edge}"
  lid-edge:
    backgroundColor: "{colors.fold}"
    textColor: "{colors.ink}"
  counter-top:
    backgroundColor: "{colors.counter}"
    textColor: "{colors.ink}"
  string:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 9px
  seal:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: 48px
    rounded: "{rounded.full}"
  tag:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.form}"
  ready-time:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  filter-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    height: 34px
---

## Overview

The object is the white cake box carried home from a bakery, seen from above. The string is the layout: one length runs down and one across, and everything is placed in the spaces between, with the bow on the knot.

## Colors

White card `#fdfbf5`, chocolate brown writing `#43291c`, and the twine red `#bb2230` for the seal, the Add button and the count. Pink `#f4c9c4` is the flavour sticker behind each tag. The counter is light wood `#bd9268`.

## Typography

Lobster is the shop's script for the name and the form heading. Quicksand, round and plain, carries the items and small capitals.

## Layout

Two equal columns with a 64px gutter where the string runs. Top left: date, name, count, meter. Top right: order form and filters. A horizontal string closes the header. Items fill both columns below, separated by dashed fold lines. Footer is split either side of the string. On a phone there is one column and only the horizontal string.

## Shapes

Softly rounded box with a fold edge under it. Round seal stickers, pill buttons, dashed lines for folds and the order slip.

## Components

- **Seal:** the checkbox. A dashed circle while open, a tilted red sticker reading done when finished.
- **String and bow:** striped gradients and a drawn bow.
- **Meter:** a short length of the same twine.
- **Order slip:** dashed border around the New task field.

## Do's and Don'ts

- Do keep content out of the path of the string.
- Do use the string as the only divider of regions.
- Don't put items in separate cards.
- Don't use any second accent colour.
