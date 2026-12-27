---
version: alpha
name: Lab Notebook
description: A to-do app written as dated entries in a graph paper laboratory notebook. Times sit in the margin and finished entries are struck once and signed off.
colors:
  primary: "#17306b"
  on-primary: "#f7f8f1"
  surface: "#f7f8f1"
  grid: "#9ec3c9"
  print: "#2d4a4f"
  margin: "#c0392b"
  muted: "#4d5a6b"
  desk: "#3b3f3a"
typography:
  display:
    fontFamily: Kalam
    fontSize: 60px
    fontWeight: 700
    lineHeight: 64px
  entry:
    fontFamily: Kalam
    fontSize: 24px
    fontWeight: 400
    lineHeight: 28px
  print:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.16em
rounded:
  none: 0px
  book: 14px
  full: 9999px
spacing:
  square: 24px
  margin: 144px
  page: 48px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.entry}"
    padding: "48px"
  title-block:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.print}"
    typography: "{typography.print}"
  red-pen:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.margin}"
  small-print:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  add-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  ruling:
    backgroundColor: "{colors.grid}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
---

## Overview

A research notebook has a printed title block, a red margin, a square grid, and a rule that nothing is erased. The layout follows those four things.

Personality: careful, handwritten, plain.

## Colors

- **Primary `#17306b`:** blue pen.
- **Margin `#c0392b`:** red pen for the margin line, strikes, ticks and sign-off.
- **Print `#2d4a4f`:** pre-printed form lines and labels.
- **Grid `#9ec3c9`:** 24px squares.

## Typography

Kalam for anything a person writes. IBM Plex Mono for anything the notebook came printed with.

## Layout

One page with a 144px margin on desktop and 64px on a phone. The title block holds title, date and count, with a plotted progress bar under it. Each entry has its time in the margin, then entry number and words, then a reference line. Spacing is in multiples of 24px.

## Shapes

Square boxes and ruled lines. The only curves are the pen loops around Add and the pressed filter.

## Components

- **Meter:** a hatched bar on an axis with one tick per task, labelled "yield".
- **Checkbox:** a printed square with a red tick that overshoots it.
- **Done row:** one red line through the words and a short signed note.
- **Footer:** witness line and page number.

## Do's and Don'ts

- Do keep times in the margin.
- Do cross out with a single line so the words stay readable.
- Don't fade or hide finished entries.
- Don't put entries in cards.
