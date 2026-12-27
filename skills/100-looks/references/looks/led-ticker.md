---
version: alpha
name: LED Ticker
description: A to-do app as a hanging LED dot matrix sign. All text on the sign is seen through one grid of round lamps.
colors:
  primary: "#ffb400"
  low: "#c8901c"
  red: "#ff5a47"
  green: "#4be06a"
  lamp-off: "#2e1c06"
  case: "#16171b"
  key: "#2b2d33"
  print: "#d9d6cc"
  room: "#0a0c11"
typography:
  sign-large:
    fontFamily: Tiny5
    fontSize: 128px
    fontWeight: 400
    lineHeight: 0.75
  sign:
    fontFamily: Tiny5
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.375
  keycap:
    fontFamily: Saira Condensed
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
rounded:
  case: 5px
  key: 7px
spacing:
  lamp: 4px
  sm: 8px
  md: 16px
  lg: 24px
components:
  panel:
    backgroundColor: "{colors.lamp-off}"
    textColor: "{colors.primary}"
    typography: "{typography.sign}"
  panel-done-row:
    backgroundColor: "{colors.lamp-off}"
    textColor: "{colors.low}"
  time:
    backgroundColor: "{colors.lamp-off}"
    textColor: "{colors.red}"
  ticker-and-tag:
    backgroundColor: "{colors.lamp-off}"
    textColor: "{colors.green}"
  housing:
    backgroundColor: "{colors.case}"
    textColor: "{colors.print}"
    rounded: "{rounded.case}"
    width: 1070px
  mode-key:
    backgroundColor: "{colors.key}"
    textColor: "{colors.print}"
    typography: "{typography.keycap}"
    rounded: "{rounded.key}"
    width: 86px
    height: 44px
  add-key:
    backgroundColor: "{colors.primary}"
    textColor: "#1c1200"
    rounded: "{rounded.key}"
    height: 44px
  room:
    backgroundColor: "{colors.room}"
---

## Overview

This look follows an amber lamp sign hung on two chains. The sign has lamp panels for what it shows and a dark housing with keys for what you press.

## Colors

- **Primary `#ffb400`:** lit amber for titles and task names, with a soft glow.
- **Low `#c8901c`:** dimmed lamps for row numbers and finished lines.
- **Red `#ff5a47`:** the open count, times and delete crosses.
- **Green `#4be06a`:** the date ticker, tags, progress and done boxes.
- **Lamp-off `#2e1c06`:** unlit panel. **Case `#16171b`**, **key `#2b2d33`**, **print `#d9d6cc`:** housing, keys and printed labels. **Room `#0a0c11`:** behind the sign.

## Typography

**Tiny5** for everything on the lamp panels, in capitals, with sizes that are whole multiples of the 4px lamp. **Saira Condensed** for printed labels and key caps.

## Layout

One housing up to 1070px. Head panel (date ticker, title, open count, lamp bar), then a strip with the entry field, Add key and three mode keys, then the task panel, then Clear done and the note. Rows are one line: box, number, name, time, tag, delete. Under 820px the strip stacks and each task puts its name on a second line. Every size inside a panel is a multiple of 4px so shapes land on lamps.

## Shapes

Panels are square. A radial gradient mask of round holes covers each panel. The housing has 5px corners and keys have 7px.

## Components

- **Ticker:** the date scrolls in steps. It stops and wraps on narrow screens and under `prefers-reduced-motion`.
- **Meter:** a row of green lamps.
- **Checkbox:** a square of amber lamps. Done: a green border and a green centre with a dark ring between them. The real input lies on top at opacity 0.
- **Done row:** the whole line drops to low brightness. No strike through.
- **Filters:** membrane keys with a pilot lamp that lights green on the pressed one.

## Do's and Don'ts

- Do keep one lamp size across every panel.
- Do show done by brightness and the green lamp box.
- Don't place smooth, unmasked text inside a panel.
- Don't animate anything except the ticker, the meter and key presses.
