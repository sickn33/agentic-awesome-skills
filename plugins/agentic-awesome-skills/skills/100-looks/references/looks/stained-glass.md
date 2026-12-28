---
version: alpha
name: Stained Glass
description: A stained glass window. The count sits in a rose, each item is a pointed pane between thick leads, and a done pane lets daylight through.
colors:
  primary: "#141210"
  stone: "#CFC4AC"
  ink: "#1D1710"
  lit: "#FFEDB0"
  gold: "#F4C95D"
  ruby: "#8C1C2A"
  sapphire: "#1D4280"
  moss: "#1F5A3C"
  plum: "#4D2A69"
  sea: "#115A66"
  rust: "#8A4210"
  on-glass: "#FFFFFF"
typography:
  headline:
    fontFamily: Cinzel
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.1
  count-lg:
    fontFamily: Cinzel
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1
  time:
    fontFamily: Cinzel
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1
  body-md:
    fontFamily: Alegreya Sans
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.25
  label-md:
    fontFamily: Cinzel
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.12em
rounded:
  square: 0px
  full: 9999px
spacing:
  lead: 8px
  pane-min: 370px
  columns: 4
  rose: 208px
components:
  pane-blue:
    backgroundColor: "{colors.sapphire}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-ruby:
    backgroundColor: "{colors.ruby}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-green:
    backgroundColor: "{colors.moss}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-plum:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-teal:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-amber:
    backgroundColor: "{colors.rust}"
    textColor: "{colors.on-glass}"
    typography: "{typography.body-md}"
  pane-lit:
    backgroundColor: "{colors.lit}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  number-roundel:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    typography: "{typography.time}"
  stone-sill:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
  leading:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.stone}"
---

## Overview

The object is a leaded church window. A rose in the pointed arch carries the count. Below and beside it are tall lancet panes, one for each task. Coloured glass means waiting; a finished pane turns pale and bright, as if the sun were behind it.

## Colors

**Primary (#141210)** lead lines and **stone (#CFC4AC)** tracery. Glass colours: **ruby**, **sapphire**, **moss**, **plum**, **sea** and **rust**, all with **on-glass** white text. **Lit (#FFEDB0)** and **gold (#F4C95D)** are daylight, with **ink (#1D1710)** text.

## Typography

**Cinzel** for inscriptions: title, count, times, labels. **Alegreya Sans** bold for the task text so it stays readable on colour.

## Layout

A 340px left column (rose window, stone sill with the form, filters, footer) and the lancets, four across and about 370px tall. A plain quarry glass pane fills the next empty place. Two across on narrow screens.

## Shapes

Pointed arches made with elliptical top radii, an 8px lead between panes, diamond quarries in the background glass, a diamond checkbox.

## Components

- **Rose:** ring of red and amber glass around the open count.
- **Meter:** amber panes filling a leaded strip.
- **Pane:** number roundel, time, text, tag, diamond mark, delete.
- **Done:** pale gold light, dark text, struck, ruby set in the diamond.
- **Filters:** three panes; the pressed one is lit.

## Do's and Don'ts

- Do keep thick dark lead between every piece of glass.
- Do use light, not a grey wash, for done.
- Don't place text straight on a busy quarry pattern.
- Don't depict figures or symbols of any particular building.
