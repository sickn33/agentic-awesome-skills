---
version: alpha
name: Typewriter Page
description: A to-do app as one typewritten memorandum. Everything sits on a fixed line grid in one face, and finished lines are typed over with x's.
colors:
  primary: "#262422"
  on-primary: "#f6f2e7"
  surface: "#f6f2e7"
  muted: "#55514b"
  accent: "#9d231c"
  correction: "#fffdf6"
  desk: "#5b4e43"
typography:
  heading:
    fontFamily: Special Elite
    fontSize: 34px
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: 0.3em
  body:
    fontFamily: Special Elite
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: Special Elite
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.85
  meter:
    fontFamily: Courier Prime
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
rounded:
  none: 0px
spacing:
  line: 28px
  half: 14px
  indent: 104px
  edge: 56px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    padding: "{spacing.edge}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
  finished-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  red-ribbon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    typography: "{typography.body}"
  hover-correction:
    backgroundColor: "{colors.correction}"
    textColor: "{colors.accent}"
  button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
---

## Overview

The object is a sheet fresh out of a typewriter. A typewriter has one size, one typeface and a fixed line feed, so hierarchy comes from capitals, letter spacing, underlines and rows of equals signs, not from scale. The single larger line is the spaced heading.

## Colors

Black ribbon `#262422` on off-white paper `#f6f2e7`, with the red half of the ribbon `#9d231c` for marks: the cross in a box, the word done, the Add key. A thin red rule shows the margin stop.

## Typography

Special Elite has the uneven strike of a worn machine. A faint text shadow and small shifts on some rows make the ink uneven. Courier Prime draws the progress bar so its characters count exactly.

## Layout

One centred sheet, 780px wide, with a 104px left margin. Order: date ranged right, spaced heading, status line, a progress bar typed as brackets and hashes, the New task line, the Show line, then the items with a half line between them. On a phone each item takes two lines.

## Shapes

Square paper and no boxes. Controls are typed characters: [ ], [X], ( ), (x), <ADD>.

## Components

- **Checkbox:** typed brackets, filled with a red X when done.
- **Finished line:** the name is overtyped with a row of x's and followed by a red done.
- **Filters:** typed radio marks with the chosen one underlined.
- **Footer:** an end of page line, a struck-through Clear done and a P.S.

## Do's and Don'ts

- Do keep every element on the line grid and in one face.
- Do cross finished text out by typing over it.
- Don't use filled buttons, cards or icons.
- Don't introduce a second colour beyond the red ribbon.
