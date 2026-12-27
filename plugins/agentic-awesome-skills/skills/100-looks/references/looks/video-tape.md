---
version: alpha
name: Video Tape Spines
description: A to-do app as a shelf of hand-labelled video tapes. Tasks stand side by side and are read sideways, finished ones get a red sticker and sit back, and on a phone the tapes lie in a stack.
colors:
  primary: "#b4232a"
  tape: "#17171a"
  label: "#f4f1e6"
  ink: "#1c1c22"
  blue: "#1d3f8f"
  display: "#7ff5e1"
  muted: "#c4c4cc"
  wall: "#d9cdb8"
  wood: "#7a4b28"
  home: "#2e7d4f"
  family: "#b4407a"
  town: "#2b62b8"
  fun: "#c77a0a"
  brown: "#8a5a3b"
typography:
  title:
    fontFamily: Permanent Marker
    fontSize: 76px
    fontWeight: 400
    lineHeight: 1
  spine:
    fontFamily: Permanent Marker
    fontSize: 27px
    fontWeight: 400
    lineHeight: 1.15
  counter:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
  meta:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.06em
rounded:
  none: 0px
  sm: 3px
  md: 6px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 20px
  spine: 118px
  height: 500px
components:
  spine:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.label}"
    typography: "{typography.meta}"
    width: 118px
    height: 500px
  spine-label:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    typography: "{typography.spine}"
  sticker:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.label}"
    rounded: "{rounded.full}"
    size: 44px
  counter:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.display}"
    typography: "{typography.counter}"
    rounded: "{rounded.md}"
  spine-small-print:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.muted}"
  date:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.blue}"
  add-field:
    backgroundColor: "{colors.label}"
    textColor: "{colors.blue}"
    height: 44px
  home-stripe:
    backgroundColor: "{colors.home}"
  family-stripe:
    backgroundColor: "{colors.family}"
  town-stripe:
    backgroundColor: "{colors.town}"
  fun-stripe:
    backgroundColor: "{colors.fun}"
  shelf:
    backgroundColor: "{colors.wood}"
  window-tape:
    backgroundColor: "{colors.brown}"
---

## Overview

This look is a shelf of home recordings, each named with a marker on a white spine label. Tasks are read along the spine. A watched tape gets a sticker and is pushed back a little.

Personality: homemade, nostalgic, tidy enough.

## Colors

- **Tape `#17171a`** bodies, **label `#f4f1e6`** paper, **ink `#1c1c22`** marker.
- **Primary `#b4232a`** stripe and sticker. Stripes follow the tag: home, family, town, fun.
- **Display `#7ff5e1`** counter, **blue `#1d3f8f`** date, **muted `#c4c4cc`** small print on tape.
- **Wall `#d9cdb8`**, **wood `#7a4b28`**, **brown `#8a5a3b`** tape in the progress window.

## Typography

**Permanent Marker** for anything written on a label. **IBM Plex Sans Condensed** bold for printed counters and buttons.

## Layout

A title label and counter above a row of 118px by 500px spines that wraps onto further shelves. Each has sticker, number, sideways label, time, tag and delete from top to bottom. Player keys, a blank tape for adding and the clear button sit below. Under 760px spines become flat tapes stacked in a column with horizontal labels.

## Shapes

Nearly square plastic with 6px top corners. Round stickers. Labels have 3px corners.

## Components

- **Spine:** vertical `writing-mode` label with a coloured stripe.
- **Done:** red SEEN sticker, struck label, spine 34px shorter.
- **Meter:** a tape window filling with brown tape.
- **Shelf:** a board drawn under each tape so rows join.

## Do's and Don'ts

- Do keep all spines the same width.
- Do turn the tapes flat on narrow screens rather than squeezing them.
- Don't draw brand marks or cover art.
- Don't centre the list in a card.
