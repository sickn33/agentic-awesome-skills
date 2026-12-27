---
version: alpha
name: Oscilloscope
description: A to-do app on a bench oscilloscope. The graticule screen holds one trace per task and the filters are soft keys beside the glass.
colors:
  primary: "#7dffa9"
  screen: "#06170f"
  dim: "#6fb489"
  amber: "#ffc65c"
  case: "#c9c5b8"
  ink: "#1d1f1b"
  key: "#eeebe2"
  orange: "#e0662f"
typography:
  title:
    fontFamily: IBM Plex Mono
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1
  task:
    fontFamily: IBM Plex Mono
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.75
  readout:
    fontFamily: IBM Plex Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.3
  panel:
    fontFamily: IBM Plex Sans Condensed
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.1em
rounded:
  screen: 16px
  key: 6px
  knob: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  division: 56px
  keys: 96px
  panel: 220px
components:
  screen:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.primary}"
    typography: "{typography.task}"
    rounded: "{rounded.screen}"
  screen-dim:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.dim}"
    typography: "{typography.readout}"
  screen-time:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.amber}"
    typography: "{typography.readout}"
  case:
    backgroundColor: "{colors.case}"
    textColor: "{colors.ink}"
    typography: "{typography.panel}"
  soft-key:
    backgroundColor: "{colors.key}"
    textColor: "{colors.ink}"
    typography: "{typography.panel}"
    height: 56px
  soft-key-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.amber}"
    typography: "{typography.panel}"
    height: 56px
  clear-button:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    typography: "{typography.panel}"
    height: 40px
  trace:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.screen}"
---

## Overview

A scope shows signals against time on a ruled screen, with soft keys next to the glass and knobs to the right. Each open task is a live trace with one pulse, stepping further along as the list goes on. A finished task is a flat line.

## Colors

**Primary `#7dffa9`** is the phosphor trace on **screen `#06170f`**. **Dim `#6fb489`** marks finished traces and secondary readouts, **amber `#ffc65c`** marks times and the date. The case is `#c9c5b8` with `#1d1f1b` print, pale keys and one orange button.

## Typography

**IBM Plex Mono** on the screen. **IBM Plex Sans Condensed** for panel lettering.

## Layout

Three columns: screen, 96px soft keys, 220px input and knobs. The readout strip at the top of the screen holds title, date, count and trigger bar. Rows are 62px channels. Under 860px the screen comes first and keys run across below it.

## Shapes

A thick dark bezel with 16px corners, rectangular keys, round knobs and a round Add button.

## Components

- **Trace:** baseline, a 46px pulse whose position comes from the row number, baseline.
- **Meter:** a segmented amber level bar.
- **Checkbox:** a glowing ring; done is a dim ring with a minus.
- **Done row:** flat dim trace, struck name.
- **Empty:** the words no signal above the app message.

## Do's and Don'ts

- Do keep glow only on live signals.
- Do align filters with the edge of the screen.
- Don't put cards on the glass.
- Don't use a second trace colour.
