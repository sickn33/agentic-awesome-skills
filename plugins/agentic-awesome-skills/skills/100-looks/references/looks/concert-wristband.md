---
version: alpha
name: Concert Wristband
description: A strip of festival wristbands. Every task is one woven band with a snap lock, a serial number and a punched tail, and a finished band is cut through.
colors:
  primary: "#ffb000"
  on-primary: "#1b120c"
  surface: "#1d2420"
  on-surface: "#f6f1e4"
  pink: "#ff5d8f"
  teal: "#59d3c4"
  lime: "#c5e84a"
  violet: "#b9a2ff"
  orange: "#ff8a3d"
  used: "#8d948c"
typography:
  display:
    fontFamily: Archivo
    fontSize: 96px
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: 0.01em
  band:
    fontFamily: Archivo
    fontSize: 26px
    fontWeight: 900
    lineHeight: 1.05
    letterSpacing: 0.02em
  time:
    fontFamily: Archivo
    fontSize: 20px
    fontWeight: 900
    lineHeight: 1
  label:
    fontFamily: Archivo
    fontSize: 12px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 0.2em
  body:
    fontFamily: Archivo
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.3
rounded:
  sm: 6px
  snap: 10px
  end: 34px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  band: 68px
components:
  header-band:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display}"
    rounded: "{rounded.end}"
  ground:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
  count:
    backgroundColor: "{colors.on-primary}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.sm}"
  band-home:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
    height: 68px
  band-family:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  band-town:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  band-fun:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  band-new:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  band-done:
    backgroundColor: "{colors.used}"
    textColor: "{colors.on-primary}"
    typography: "{typography.band}"
  time-box:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.on-primary}"
    typography: "{typography.time}"
  filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    height: 36px
  filter-pressed:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
  snap-lock:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.snap}"
    size: 46px
---

## Overview

This look follows a real object: the woven wristband handed over at a festival gate. Each task is one band laid flat: a snap lock at the left end, the name woven large across the middle, and a punched tail with a serial number. Bands are loud in colour and lie on a dark ground, like a handful tipped onto a table.

## Colors

- **Primary (#ffb000):** the header band and the Add button.
- **Band colours:** pink for home, teal for family, lime for town, violet for fun, orange for new tasks. Colour carries the category.
- **Used (#8d948c):** a band that has been worn out loses its colour.
- **On-primary (#1b120c):** near black ink on every band.
- **Surface (#1d2420) and on-surface (#f6f1e4):** the dark ground and the pale type on it.

## Typography

One variable family, **Archivo**, used at different widths: condensed 900 for names, times and the title, extended and widely tracked for the small labels.

## Layout

A header band with the date, title, count and progress, then the add form in a stitched outline, then the filters, then one band per task. Each band is a grid: lock, name, time, category, serial number, tail. Bands are offset by a few pixels so the stack looks hand laid. On a phone the name takes the first line and time and category sit under it.

## Shapes

Left ends are nearly square where the lock sits, right ends are rounded like a cut strap. Round holes are punched down the tail. A weave is drawn with two fine diagonal line patterns.

## Components

- **Snap lock (checkbox):** a silver block with a round stud that fills with ink and a tick.
- **Progress:** a row of woven ticks filling a slot in the header band.
- **Done band:** grey, name struck through, and sliced clean through with a slanted gap.
- **Filters:** square gate signs; the pressed one is solid pale.

## Do's and Don'ts

- Do keep one band per task, edge to edge.
- Do cut a finished band instead of only fading it.
- Don't put a card or panel behind the bands.
- Don't use a gradient across a band.
