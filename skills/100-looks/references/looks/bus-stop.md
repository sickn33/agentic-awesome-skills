---
version: alpha
name: Bus Stop
description: A to-do app as a bus stop. The flag on the pole carries the title and counts, and tasks are departures in a framed timetable case strung on one line of stops.
colors:
  primary: "#b5121b"
  white: "#fdfdfb"
  ink: "#161b22"
  muted: "#4d5661"
  steel: "#8b949c"
  yellow: "#ffd21f"
  pale: "#eceff1"
  frame: "#333b44"
  home: "#0b6b3a"
  family: "#8a2a7b"
  town: "#14529e"
  fun: "#a34a00"
  sky: "#a9c6da"
typography:
  flag:
    fontFamily: Overpass
    fontSize: 68px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.02em
  route:
    fontFamily: Overpass
    fontSize: 28px
    fontWeight: 800
    lineHeight: 1
  destination:
    fontFamily: Overpass
    fontSize: 21px
    fontWeight: 800
    lineHeight: 1.15
  time:
    fontFamily: Overpass Mono
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1
  meta:
    fontFamily: Overpass
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.3
rounded:
  none: 0px
  sm: 6px
  md: 10px
  lg: 18px
  full: 9999px
spacing:
  xs: 6px
  sm: 8px
  md: 16px
  lg: 28px
  row: 68px
  column: 300px
components:
  flag:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.flag}"
    rounded: "{rounded.md}"
    width: 300px
  departure:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.destination}"
    height: 68px
  departure-alt:
    backgroundColor: "{colors.pale}"
    textColor: "{colors.ink}"
  departure-meta:
    backgroundColor: "{colors.pale}"
    textColor: "{colors.muted}"
    typography: "{typography.meta}"
  route-default:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.route}"
    rounded: "{rounded.sm}"
  route-home:
    backgroundColor: "{colors.home}"
    textColor: "{colors.white}"
  route-family:
    backgroundColor: "{colors.family}"
    textColor: "{colors.white}"
  route-town:
    backgroundColor: "{colors.town}"
    textColor: "{colors.white}"
  route-fun:
    backgroundColor: "{colors.fun}"
    textColor: "{colors.white}"
  case-head:
    backgroundColor: "{colors.frame}"
    textColor: "{colors.white}"
  add-panel:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  departed-badge:
    backgroundColor: "{colors.white}"
    textColor: "{colors.muted}"
  departed-outline:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.ink}"
  sky:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.ink}"
---

## Overview

This look is a roadside stop: a metal pole, a red flag sticking out from it, and a glazed case holding the timetable. Each task is a departure with a route number, a destination and a time, and the stops are joined by one line so progress reads down the case.

Personality: public, clear, matter of fact.

## Colors

- **Primary `#b5121b`** flag and line. **White `#fdfdfb`** case paper, **pale `#eceff1`** alternate rows.
- **Ink `#161b22`** text, **muted `#4d5661`** details, **steel `#8b949c`** departed outlines.
- Route tiles follow the tag: **home `#0b6b3a`**, **family `#8a2a7b`**, **town `#14529e`**, **fun `#a34a00`**.
- **Yellow `#ffd21f`** add panel and pressed filter, **frame `#333b44`**, **sky `#a9c6da`**.

## Typography

**Overpass**, drawn from road lettering, for everything; **Overpass Mono** for times.

## Layout

The pole runs the full height at the left. The flag, filters, add panel and footer form a 300px column beside it, and the timetable case takes the rest. Rows are 68px: stop marker, route tile, destination with "via" tag, time, delete. One column under 860px.

## Shapes

The flag has small corners on the pole side and large ones outward. Stop markers are ringed circles. The case has an 18px rounded frame.

## Components

- **Checkbox:** a stop on the line; done is a filled stop.
- **Done:** route tile becomes a grey outline, name and time struck, "departed" added.
- **Counts:** two route-number tiles on the flag.
- **Meter:** a yellow bar at the foot of the flag.

## Do's and Don'ts

- Do keep the stop line unbroken.
- Do let route colour come from the tag.
- Don't use any transport operator's mark.
- Don't put glare across the rows.
