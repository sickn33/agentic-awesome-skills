---
version: alpha
name: Record Sleeve
description: The back cover of a vinyl record sleeve. Tasks are tracks in two sides with running times, and the record slides further out as they get done.
colors:
  primary: "#1b1712"
  surface: "#e4a62f"
  field: "#f7ead0"
  muted: "#55483a"
  room: "#2c2a28"
typography:
  display:
    fontFamily: Anton
    fontSize: 180px
    fontWeight: 400
    lineHeight: 0.92
  side:
    fontFamily: Anton
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1
  track:
    fontFamily: Work Sans
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.35
  note:
    fontFamily: Work Sans
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: 0.08em
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  margin: 34px
  sleeve: 840px
  disc: 520px
components:
  sleeve:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.track}"
    padding: 34px
    width: 840px
  title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  side-head:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.side}"
  field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    height: 42px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.field}"
    rounded: "{rounded.none}"
    height: 42px
  button-clear:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.note}"
  play-mark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    size: 30px
  room:
    backgroundColor: "{colors.room}"
    textColor: "{colors.field}"
---

## Overview

This look follows the back of a record sleeve: a huge condensed title, two columns of tracks headed Side A and Side B, and small print at the foot. The black disc peeks out of the right edge.

## Colors

One mustard card, one near black ink, a cream field for writing, and a charcoal room behind.

## Typography

**Anton** for the title, count and side headings, **Work Sans** for tracks and liner text, italics in brackets for the category.

## Layout

A sleeve 840px wide. Catalogue line, title with the count beside it, progress rule, the "bonus track" write-in, text tabs, then tracks in two columns. The fifth visible task starts Side B. On a phone there is one column.

## Shapes

Square card, heavy rules under side headings, thin rules under each track, circles only for the play marks and the disc.

## Components

- **Play mark (checkbox):** a ringed triangle; a solid disc when the track is played.
- **Progress:** a rule that fills, and the record slides out as it does.
- **Done track:** regular weight and struck through.

## Do's and Don'ts

- Do set running times flush right.
- Do keep one ink on the card.
- Don't add artist or label names or logos.
- Don't turn tracks into cards.
