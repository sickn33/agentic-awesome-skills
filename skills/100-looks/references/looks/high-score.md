---
version: alpha
name: High Score Table
description: A to-do app as an arcade high score table in pixel type. Tasks are ranked entries, finished ones are marked CLEAR, and the filters are the cabinet's buttons.
colors:
  primary: "#ffe14a"
  screen: "#08060f"
  white: "#f6f4ff"
  muted: "#a9a3c4"
  pink: "#ff5fa8"
  cyan: "#4ce6f0"
  green: "#62f27a"
  orange: "#ff9d3b"
  cabinet: "#2b1d5c"
typography:
  marquee:
    fontFamily: Press Start 2P
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1.2
  heading:
    fontFamily: Press Start 2P
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  entry:
    fontFamily: Press Start 2P
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: Press Start 2P
    fontSize: 10px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  md: 26px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  row: 44px
  button: 46px
components:
  screen:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.white}"
    typography: "{typography.entry}"
  marquee:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.primary}"
    typography: "{typography.marquee}"
  row-first:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.primary}"
    height: 44px
  row-second:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.orange}"
  row-third:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.pink}"
  row-fourth:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.cyan}"
  row-fifth:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.green}"
  row-done:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.muted}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.screen}"
    height: 40px
  control-deck:
    backgroundColor: "{colors.cabinet}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
---

## Overview

This look is the score screen an arcade machine shows between games, inside its cabinet. Tasks are entries with a rank and a name, and the time takes the score column.

Personality: loud, competitive, cheerful.

## Colors

- **Screen `#08060f`** with faint scan lines, **cabinet `#2b1d5c`** frame.
- Ranks cycle through **primary `#ffe14a`**, **orange `#ff9d3b`**, **pink `#ff5fa8`**, **cyan `#4ce6f0`** and **green `#62f27a`**.
- **White `#f6f4ff`** controls, **muted `#a9a3c4`** small print and cleared names.

## Typography

**Press Start 2P** only. 56px title with a hard pink offset, 13px entries, 8 to 10px labels.

## Layout

One cabinet up to 920px: score header, name entry line, a band of three round buttons, the table (rank, time, name, stage, star box, delete) and the bottom strip. Under 640px the time and stage move below the name.

## Shapes

Pixel squares for boxes and buttons with hard offset shadows. The only circles are the arcade buttons. The done star is cut with `clip-path`.

## Components

- **Entry:** ordinal rank, time, upper case name, stage tag.
- **Done:** gold star, struck name, a solid CLEAR! chip in the rank colour.
- **Meter:** a power bar in green blocks that fills in steps.
- **Filters:** round cabinet buttons; the pressed one is sunk with a yellow ring.

## Do's and Don'ts

- Do keep one pixel face everywhere.
- Do colour a whole entry with its rank colour.
- Don't use smooth gradients or blurred cards.
- Don't animate blinking text.
