---
version: alpha
name: Radio Dial
description: A to-do app as an old wooden radio. Tasks are stations on a lit dial, each further along the band, with a red needle showing how much is done.
colors:
  primary: "#ffbe4d"
  glass: "#1d1408"
  lit: "#ffe9b3"
  dim: "#c0a978"
  needle: "#ff5a45"
  brass: "#d9b45f"
  ivory: "#f3e9d2"
  ink: "#261505"
  wood: "#5b2f17"
typography:
  badge:
    fontFamily: Limelight
    fontSize: 46px
    fontWeight: 400
    lineHeight: 1
  frequency:
    fontFamily: Limelight
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1
  station:
    fontFamily: Josefin Sans
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.04em
  label:
    fontFamily: Josefin Sans
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.12em
rounded:
  key: 8px
  glass: 12px
  pill: 40px
  cabinet: 120px
spacing:
  sm: 8px
  md: 16px
  lg: 34px
  step: 56px
  row: 44px
components:
  dial:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.lit}"
    typography: "{typography.station}"
    rounded: "{rounded.glass}"
  dial-dim:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.dim}"
    typography: "{typography.station}"
  dial-frequency:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.primary}"
    typography: "{typography.frequency}"
  name-plate:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.pill}"
  cabinet:
    backgroundColor: "{colors.wood}"
    textColor: "{colors.ivory}"
    typography: "{typography.label}"
  piano-key:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: 58px
  piano-key-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: 58px
  needle:
    backgroundColor: "{colors.needle}"
    textColor: "{colors.ink}"
---

## Overview

On a tuning dial the stations are lettered at different points along a band. Here each task steps one place to the right, the time is read like a frequency, and a needle crosses the glass at the share of work done.

## Colors

Walnut `#5b2f17`, brass `#d9b45f`, black dial glass `#1d1408` lit in `#ffe9b3`, amber `#ffbe4d` for lamps and frequencies, `#ff5a45` for the needle only.

## Typography

**Limelight** for the name plate and frequencies. **Josefin Sans** for station names and lettering.

## Layout

Top to bottom: speaker cloth with date, name plate and count; the printed scale; the glass with stations; piano keys beside the tuning window; knobs and clear. Each row is offset by 56px times its number, repeating after seven. Under 860px the step shrinks to 6px.

## Shapes

A cabinet with a deeply rounded top, round lamps and knobs, rounded key ends.

## Components

- **Meter:** the tuning scale with the red needle, continued down the glass.
- **Checkbox:** a lit station lamp; done puts the lamp out.
- **Done row:** dim and struck through.
- **Filters:** three piano keys; the pressed key sits down and glows.
- **Add:** a brass knob beside an ivory window.

## Do's and Don'ts

- Do keep the stations stepped, not left aligned.
- Do use red only for the needle and delete hover.
- Don't letter real station names.
- Don't box each row.
