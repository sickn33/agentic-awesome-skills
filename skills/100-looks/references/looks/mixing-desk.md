---
version: alpha
name: Mixing Desk
description: Mixing desk channel strips labelled with masking tape. Each task is an upright channel whose fader goes down when it is done.
colors:
  primary: "#17181a"
  tape: "#eadfb4"
  tape-used: "#c6bd96"
  strip: "#2b2d31"
  desk: "#3a3d42"
  on-desk: "#e8e6df"
  led: "#8dff9a"
  warn: "#ff7a63"
  cap: "#d9dbde"
  wood: "#5a3820"
  knob-home: "#5fe06b"
  knob-family: "#5ab4ff"
  knob-town: "#f4d23c"
  knob-fun: "#ff8ad0"
typography:
  display:
    fontFamily: Gochi Hand
    fontSize: 62px
    fontWeight: 400
    lineHeight: 1
  tape:
    fontFamily: Gochi Hand
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.05
  readout:
    fontFamily: Barlow Semi Condensed
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.3
  label:
    fontFamily: Barlow Semi Condensed
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.16em
rounded:
  sm: 4px
  lg: 10px
spacing:
  xs: 3px
  sm: 8px
  md: 16px
  lg: 34px
  strip: 134px
  fader: 150px
components:
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-desk}"
    rounded: "{rounded.lg}"
  cheek:
    backgroundColor: "{colors.wood}"
    width: 14px
  knob-home:
    backgroundColor: "{colors.knob-home}"
    size: 34px
  knob-family:
    backgroundColor: "{colors.knob-family}"
    size: 34px
  knob-town:
    backgroundColor: "{colors.knob-town}"
    size: 34px
  knob-fun:
    backgroundColor: "{colors.knob-fun}"
    size: 34px
  strip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.on-desk}"
    width: 134px
  tape-label:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.primary}"
    typography: "{typography.tape}"
  tape-done:
    backgroundColor: "{colors.tape-used}"
    textColor: "{colors.primary}"
    typography: "{typography.tape}"
  title:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  readout:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.led}"
    typography: "{typography.readout}"
  count:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.warn}"
    typography: "{typography.readout}"
  fader-track:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-desk}"
    height: 150px
  button:
    backgroundColor: "{colors.cap}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 40px
  filter:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.on-desk}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
  filter-pressed:
    backgroundColor: "{colors.cap}"
    textColor: "{colors.primary}"
---

## Overview

This look follows a small mixing desk at a gig. Tasks stand side by side as channels, read top to bottom: channel number, two knobs, category, fader, time, and the name on a strip of masking tape at the foot.

## Colors

Grey desk with wooden cheeks (`#5a3820`), darker channel strips, cream tape, green readouts, a red count, and one knob colour per category: home green `#5fe06b`, family blue `#5ab4ff`, town yellow `#f4d23c`, fun pink `#ff8ad0`, and new in the red of the count, `#ff7a63`.

## Typography

**Gochi Hand** for anything written on tape, **Barlow Semi Condensed** for printed legends and readouts.

## Layout

Title tape, stereo meter and count across the top, order tape and filter keys, then a grid of strips at least 134px wide. On a phone there are three strips across and one knob each.

## Shapes

Flat panels with small radii, round knobs, a slot with tick marks for each fader, torn edges on the title tape.

## Components

- **Fader (checkbox):** the cap sits at the top marked ON and slides to the bottom marked DONE.
- **Progress:** a segmented level meter.
- **Done channel:** tape darkens, name struck in red, readout goes dull.

## Do's and Don'ts

- Do keep channels upright and equal in width.
- Do write names only on tape.
- Don't use the knobs as controls; they are decoration.
- Don't add brand panels.
