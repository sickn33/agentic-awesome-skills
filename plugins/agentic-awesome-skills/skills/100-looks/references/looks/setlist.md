---
version: alpha
name: Setlist
description: A band setlist taped to a stage floor. Item names are written huge in marker, a finished one is struck through, and gaffer tape holds the sheet.
colors:
  primary: "#121212"
  surface: "#F7F6F1"
  muted: "#4D4C49"
  accent: "#C0261C"
  tape: "#2B2C2E"
  masking: "#E7D7A4"
  on-tape: "#FFFFFF"
  floor: "#1B1A19"
typography:
  song:
    fontFamily: Permanent Marker
    fontSize: 36px
    fontWeight: 400
    lineHeight: 1.15
  headline:
    fontFamily: Permanent Marker
    fontSize: 46px
    fontWeight: 400
    lineHeight: 1.1
  detail:
    fontFamily: Archivo Narrow
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.3
  label-md:
    fontFamily: Archivo Narrow
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.18em
rounded:
  none: 0px
  full: 9999px
spacing:
  sheet: 880px
  row: 72px
  sheet-pad: 46px
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.song}"
  row-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.song}"
  tag-circle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    typography: "{typography.detail}"
  masking-strip:
    backgroundColor: "{colors.masking}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  tab-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-tape}"
    typography: "{typography.label-md}"
  gaffer:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.on-tape}"
  stage:
    backgroundColor: "{colors.floor}"
    textColor: "{colors.on-tape}"
---

## Overview

The object is the sheet a band tapes to the stage by the singer's feet. It must be read from standing height in bad light, so song names are very large. Songs come first; the place to write another one is underneath. A break marked encore falls before the sixth item.

## Colors

**Surface (#F7F6F1)** paper, **primary (#121212)** marker, **accent (#C0261C)** a second red marker for tags, ticks and the encore. **Masking (#E7D7A4)** tape strips, **tape (#2B2C2E)** gaffer, **muted (#4D4C49)** for played songs, **floor (#1B1A19)** stage.

## Typography

**Permanent Marker** for songs (36px capitals), title and controls written by hand. **Archivo Narrow** bold for times and printed labels.

## Layout

One sheet, 880px at most, slightly turned. Header line, then the numbered songs, then the masking tape add strip, filter tabs and footer. On a phone time and tag drop under the song name.

## Shapes

Torn tape edges made with clip-path, hand drawn circles for tags and checkboxes, a faint shoe print on the paper.

## Components

- **Header:** date, underlined title, count, red progress line.
- **Song row:** number, name, time, circled tag, round mark, delete.
- **Done:** name struck with a marker line, red tick.
- **Encore divider:** dashed line with the word, placed by position.
- **Filters:** three torn tape tabs, pressed one black.

## Do's and Don'ts

- Do keep song names far larger than everything else.
- Do tape all four corners.
- Don't put the form above the songs.
- Don't rule every row; spacing separates them.
