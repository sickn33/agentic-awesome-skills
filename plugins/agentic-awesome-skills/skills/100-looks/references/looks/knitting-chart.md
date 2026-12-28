---
version: alpha
name: Knitting Chart
description: A to-do app as a knitting pattern chart. Tasks are chart rows read from the bottom, numbered on alternate sides, with a symbol legend.
colors:
  primary: "#8d2f52"
  on-primary: "#fffefa"
  paper: "#fffefa"
  ink: "#2a2430"
  muted: "#5a5262"
  wool: "#efd3dc"
  grid: "#968e9e"
  desk: "#d8d2c4"
  focus: "#46624a"
typography:
  title:
    fontFamily: Alegreya
    fontSize: 62px
    fontWeight: 700
    lineHeight: 1
  row:
    fontFamily: Alegreya Sans
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.25
  body:
    fontFamily: Alegreya Sans
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.75
  label:
    fontFamily: Alegreya Sans
    fontSize: 13px
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: 0.2em
rounded:
  none: 0px
spacing:
  stitch: 26px
  sm: 8px
  md: 14px
  lg: 32px
  legend: 270px
components:
  page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "{spacing.lg}"
  chart-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.row}"
    height: 52px
    rounded: "{rounded.none}"
  chart-row-done:
    backgroundColor: "{colors.wool}"
    textColor: "{colors.ink}"
  done-text:
    backgroundColor: "{colors.wool}"
    textColor: "{colors.muted}"
  worked-square:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: "{spacing.stitch}"
  grid-rule:
    backgroundColor: "{colors.grid}"
    textColor: "{colors.ink}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.ink}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.on-primary}"
---

## Overview

The object is a printed knitting chart. It is read from the bottom up, right-side rows are numbered on the right and wrong-side rows on the left, every stitch is a symbol in a square, and a legend explains the symbols.

## Colors

White pattern paper, dark ink, one yarn colour `#8d2f52` with its pale tint `#efd3dc` for rows already worked. Grid lines are grey.

## Typography

Alegreya for the pattern name and headings in the serif of a pattern leaflet, Alegreya Sans for rows and the key.

## Layout

A header with pattern number, meter and count. The chart sits at the left with row 1 at the bottom, so new tasks appear on top. The legend column at the right holds the form, filters, key and Clear done. On a phone the stitch band moves under the name.

## Shapes

Square cells of 26px, 1px rules, no rounding.

## Components

- **Row square:** the checkbox. White while open, solid yarn colour when worked.
- **Stitch band:** a row of one symbol chosen by the tag.
- **Meter:** a strip of knitted stitches.
- **Key:** lists every symbol.

## Do's and Don'ts

- Do number rows on alternating sides.
- Do read from the bottom.
- Don't turn rows into separate cards.
- Don't use colour to tell tags apart; the symbol does that.
