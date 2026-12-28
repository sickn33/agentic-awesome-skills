---
version: alpha
name: Playing Cards
description: A hand of playing cards fanned on green baize. Each task is a card in an arc with its number as the rank, and a finished card is played down out of the hand.
colors:
  primary: "#171717"
  surface: "#fffdf6"
  baize: "#0d4a32"
  cream: "#f6efdc"
  gold: "#f0cf77"
  heart: "#b3231b"
  newblue: "#1b4fa8"
  played: "#c9c6bb"
  muted: "#55504a"
typography:
  display:
    fontFamily: Playfair Display
    fontSize: 62px
    fontWeight: 900
    lineHeight: 1
  rank:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: 900
    lineHeight: 1
  card:
    fontFamily: Playfair Display
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: Source Serif 4
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  card: 12px
  pill: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  card-width: 162px
  card-height: 244px
components:
  table:
    backgroundColor: "{colors.baize}"
    textColor: "{colors.cream}"
    typography: "{typography.body}"
  title:
    backgroundColor: "{colors.baize}"
    textColor: "{colors.cream}"
    typography: "{typography.display}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.card}"
    rounded: "{rounded.card}"
    width: 162px
    height: 244px
  card-done:
    backgroundColor: "{colors.played}"
    textColor: "{colors.primary}"
    typography: "{typography.card}"
  rank-red:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.heart}"
    typography: "{typography.rank}"
  rank-new:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.newblue}"
    typography: "{typography.rank}"
  card-category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 40px
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    height: 42px
  filter:
    backgroundColor: "{colors.baize}"
    textColor: "{colors.gold}"
    rounded: "{rounded.pill}"
    height: 38px
  filter-pressed:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.baize}"
---

## Overview

This look follows a hand of cards held over a card table. The list is not a column: each task is a card, the cards are fanned in an arc, and the number of the task is the rank in the corner. The category picks the suit.

## Colors

Green baize, off white card stock, black and red as on any deck, a blue for new tasks, gold for the table accents and a grey card for one that has been played.

## Typography

**Playfair Display** for the title, ranks and task names, **Source Serif 4** for the rest.

## Layout

Title, count and chip meter across the top, then the order line and filters, then the hand. Cards are 162 by 244px, slightly overlapped, rotated around the middle of each group of seven. On a phone they become two columns with a small alternating tilt.

## Shapes

Rounded card corners, round poker chips, pill buttons with dashed edges. Suits are drawn with text symbols.

## Components

- **Chip (checkbox):** a grey edged chip in the lower left; red edged with a tick when done.
- **Done card:** grey, turned further and pushed below the hand, name struck through.
- **Hover and focus:** the card lifts out of the fan.

## Do's and Don'ts

- Do keep the rank and suit in the corners.
- Do keep the whole task name readable; overlap edges only.
- Don't turn a played card face down.
- Don't draw picture cards or a deck brand.
