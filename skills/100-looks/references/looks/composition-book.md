---
version: alpha
name: Composition Book
description: A black and white marbled composition notebook. The marbled cover fills the screen behind a cloth-tape spine, a white label plate carries the title, and the list is the class-schedule table printed inside the cover.
colors:
  primary: "#111111"
  cover-white: "#f3f0e6"
  card: "#f7f3e7"
  stock: "#ebe3cd"
  pencil: "#3a3a3a"
  rubbed: "#565656"
  alert: "#a8261d"
typography:
  display:
    fontFamily: Rokkitt
    fontSize: 76px
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: 0.07em
  caption:
    fontFamily: Rokkitt
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.16em
  hand-lg:
    fontFamily: Patrick Hand
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1.15
  hand-sm:
    fontFamily: Patrick Hand
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
  sm: 3px
  md: 6px
  lg: 10px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  xl: 48px
  spine: 72px
  row: 50px
components:
  cover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.cover-white}"
  label-plate:
    backgroundColor: "{colors.card}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  fill-in-line:
    backgroundColor: "{colors.card}"
    textColor: "{colors.pencil}"
    typography: "{typography.hand-lg}"
  schedule-table:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.primary}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
  schedule-row:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.pencil}"
    typography: "{typography.hand-lg}"
    height: "{spacing.row}"
  schedule-row-done:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.rubbed}"
    typography: "{typography.hand-sm}"
  button-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.sm}"
    height: 36px
  button-delete-hover:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.alert}"
  tick-box:
    backgroundColor: "{colors.card}"
    textColor: "{colors.pencil}"
    rounded: "{rounded.none}"
    size: 22px
---

## Overview

This look follows a real object: the black and white marbled composition notebook that schoolchildren carry. Three parts of the book become three parts of the screen. The marbled cover is the whole background. The black cloth tape that binds the book is a fixed strip down the left edge. The white label plate, where the owner writes a name and subject, holds the title, the date and the count. The task list is the class-schedule table that is printed on the inside of the cover: a full black grid with small printed column heads and pencil handwriting in the cells.

The mood is plain, sturdy and a little stern. Nothing is soft, nothing floats, there are no gradients and no colour apart from one red used for focus and for the delete hover.

## Colors

- **Primary (#111111):** printer's black. The marble, the tape, every rule and border, all printed captions, and the Add button.
- **Cover white (#f3f0e6):** the off-white flecks of the marble.
- **Card (#f7f3e7):** the label plate and the small printed box at the foot of the cover.
- **Stock (#ebe3cd):** the buff cardstock of the inside cover, behind the form, the filters and the table.
- **Pencil (#3a3a3a):** all handwriting: date, count, task text, time, tag, ticks, the progress shading.
- **Rubbed (#565656):** struck-out handwriting on done rows.
- **Alert (#a8261d):** focus rings and the delete hover only.

The marble is drawn, not loaded: an SVG `feTurbulence` fractal noise (base frequency 0.05, three octaves) pushed through a hard alpha threshold so it gives black blobs on cover white, tiled at 360px.

## Typography

Two voices that never mix. **Rokkitt 800**, upper case with wide tracking (0.07em to 0.34em), is everything the factory printed: the title at 76px, the 11 to 15px captions, the table heads, the buttons. **Patrick Hand** is everything the owner wrote in pencil: 23px for task text and the fill-in lines, 19px for time and tag. Printed text is always black; handwriting is always pencil grey.

## Layout

On a wide screen the page is two columns centred on the cover: a 372px label plate on the left and a table up to 640px wide on the right, 56px apart, with 48px of marble around them. The spine strip is 72px wide and fixed. The label plate sits a little lower than the table top, as a stuck-on label would. A small printed box with the note and the clear button sits at the bottom of the left column.

Under 900px it becomes one column: spine 20px, label plate, then the table. Each row then stacks the time and tag under the task text, and the column heads are dropped.

The form, the filters and the table are one printed plate: they share one border and one background with no gap between them.

## Shapes

Square and ruled. Corners are 2 to 6px, the label plate 10px. The label plate has a 4px border with a second hairline frame inside it. Section breaks are double rules (5 to 6px double). The table is a full grid of 1.5px black rules, vertical as well as horizontal. There are no shadows except a hard one under the spine.

## Components

- **Label plate:** title in upper case over a double rule; two fill-in lines, each a tiny printed caption ("Date", "Left") followed by pencil handwriting sitting on a 1.5px rule.
- **Progress ruler:** a printed ruler with a tick every 2% and a longer tick every 10%. Progress is a band of pencil shading along its bottom edge, as wide as the share done.
- **New task line:** printed caption, a write-on line (bottom border only), and a solid black Add button.
- **Filters:** three printed tick boxes with captions. The pressed one holds a pencil cross.
- **Schedule row:** six cells: tick box, printed number, task, time, class (the tag), delete. Row height 50px. The tick box is drawn at 22px, but its whole cell is the target, never less than 44px wide.
- **Done:** a large pencil tick that overshoots its box, and the task text struck through with a 2px pencil line.

## Do's and Don'ts

- Do keep printed text and handwriting in separate fonts and separate colours.
- Do rule every cell of the table; the grid is what makes it read as the inside cover.
- Do let the marble show on all sides of the plates.
- Don't put any text straight on the marble; it is unreadable there.
- Don't add colour, rounded cards, soft shadows or gradients.
- Don't replace the marble with a photo; draw it with noise and a threshold.
