---
version: alpha
name: Sheet Music
description: A to-do app engraved as a page of music. Each task is a bar with a note, the time as tempo mark and the words as lyric.
colors:
  primary: "#8e2318"
  on-primary: "#ffffff"
  surface: "#fbf6e9"
  ink: "#1c1915"
  muted: "#5d564a"
  stand: "#4a2f27"
typography:
  display:
    fontFamily: EB Garamond
    fontSize: 76px
    fontWeight: 700
    lineHeight: 1
  lyric:
    fontFamily: EB Garamond
    fontSize: 21px
    fontWeight: 500
    lineHeight: 1.2
  mark:
    fontFamily: EB Garamond
    fontSize: 18px
    fontWeight: 700
    lineHeight: 32px
rounded:
  none: 0px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  system: 28px
  stave-line: 12px
  bars-per-system: 2
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.lyric}"
  tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  tick:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  del-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  stand:
    backgroundColor: "{colors.stand}"
    textColor: "{colors.on-primary}"
---

## Overview

A printed score: title centred, a line of small directions, then systems of staves with bars, lyrics under the notes and a final double barline.

Personality: classic, restrained.

## Colors

- **Ink `#1c1915`** on cream **surface `#fbf6e9`**.
- **Primary `#8e2318`:** ticks, strikes and Clear done.
- **Stand `#4a2f27`:** wood behind the pages.

## Typography

EB Garamond for everything. Italic for directions and tags.

## Layout

Two bars make a system on desktop, one on a phone, each system opening with a clef. A bar holds tempo (time), stave with note, lyric and tag. The last bar ends with a double barline.

## Shapes

Hairlines and barlines only. Note heads are tilted ovals with stems; their height changes by row.

## Components

- **Checkbox:** the note head. Open note means not played, filled note with a tick means done.
- **Meter:** a crescendo hairpin that inks in.
- **Filters:** italic words, the pressed one between a single and a double rule.
- **Empty:** a blank stave.

## Do's and Don'ts

- Do keep the stave continuous across a system.
- Do put words under the note.
- Don't box the bars.
- Don't replace the note with a square checkbox.
