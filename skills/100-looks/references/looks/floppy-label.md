---
version: alpha
name: Floppy Label
description: A to-do app as one 3.5 inch floppy disk. Filters are stamped on the metal shutter and the list is hand written on the ruled paper label.
colors:
  primary: "#24345c"
  on-primary: "#ffffff"
  label: "#fbf8ee"
  ink: "#17264f"
  muted: "#4d566e"
  rule: "#8fb1d8"
  red: "#b32d22"
  metal: "#c6cbd2"
  key: "#f3f4f6"
  stripe: "#e4572e"
  desk: "#d8d5cc"
typography:
  title:
    fontFamily: Kalam
    fontSize: 54px
    fontWeight: 700
    lineHeight: 1.1
  task:
    fontFamily: Kalam
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.25
  hand:
    fontFamily: Kalam
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.3
  print:
    fontFamily: Archivo Narrow
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  tab: 2px
  key: 4px
  label: 8px
  corner: 34px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
  disk: 800px
  side: 76px
components:
  label:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    typography: "{typography.task}"
    rounded: "{rounded.label}"
  label-muted:
    backgroundColor: "{colors.label}"
    textColor: "{colors.muted}"
    typography: "{typography.hand}"
  number:
    backgroundColor: "{colors.label}"
    textColor: "{colors.red}"
    typography: "{typography.print}"
  shell:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.print}"
  shutter:
    backgroundColor: "{colors.metal}"
    textColor: "{colors.ink}"
    typography: "{typography.print}"
  filter:
    backgroundColor: "{colors.key}"
    textColor: "{colors.ink}"
    typography: "{typography.print}"
    height: 44px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.print}"
    height: 44px
  delete-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-primary}"
    typography: "{typography.print}"
  ruled-line:
    backgroundColor: "{colors.rule}"
  stripe:
    backgroundColor: "{colors.stripe}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.ink}"
---

## Overview

A floppy disk has a square plastic shell with one cut corner, a sliding metal shutter and a paper label someone wrote on. The whole app is that one disk.

## Colors

Navy shell `#24345c`, cream label `#fbf8ee`, blue-black pen `#17264f`, blue ruled lines `#8fb1d8`, red for numbers and crosses, and an orange stripe at the head of the label.

## Typography

**Kalam** is the handwriting: title, tasks and times. **Archivo Narrow** is what the maker printed: labels, buttons, tags written as file extensions.

## Layout

A centred shell up to `800px`. From the top: shutter with the filters, label with title, date, count and space bar, the new task line, then ruled rows. The bottom of the shell holds Clear done, the small print and two square holes. Under 700px rows become two lines.

## Shapes

One large 34px corner top right, small square holes, a rectangular window in the shutter and an HD mark.

## Components

- **Meter:** disk space in blocks, filled by tasks done.
- **Checkbox:** a small square; done is a red pen cross.
- **Done row:** lighter hand, red line through.
- **Delete:** a cross that turns red on hover.

## Do's and Don'ts

- Do keep the label inside the shell with plastic visible around it.
- Do write user content in the hand face.
- Don't add a logo or a maker name.
- Don't turn the rows into cards.
