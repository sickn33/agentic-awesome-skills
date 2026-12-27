---
version: alpha
name: Contact Sheet
description: A to-do app as a photographer's contact sheet. Each task is a frame on a film strip and finished frames are ringed with a red grease pencil.
colors:
  primary: "#ff5a3c"
  on-primary: "#0e0e0d"
  sheet: "#0e0e0d"
  film: "#1d1c1a"
  caption: "#e6e3da"
  ink: "#141412"
  white: "#eceae3"
  amber: "#f0a83a"
  muted: "#aaa79e"
  desk: "#d8d5cd"
typography:
  pencil:
    fontFamily: Permanent Marker
    fontSize: 72px
    fontWeight: 400
    lineHeight: 1
  caption:
    fontFamily: IBM Plex Mono
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  edge:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0.16em
rounded:
  none: 0px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 32px
  frames: 4
  frames-phone: 2
  photo: 100px
components:
  contact:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.white}"
  strip:
    backgroundColor: "{colors.film}"
    textColor: "{colors.amber}"
    typography: "{typography.edge}"
  frame-caption:
    backgroundColor: "{colors.caption}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
  mark:
    backgroundColor: "{colors.film}"
    textColor: "{colors.muted}"
  printed:
    backgroundColor: "{colors.film}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  add-strip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    height: 36px
  delete-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.ink}"
---

## Overview

This look is a darkroom contact sheet. **Tasks are exposures**, printed in order on strips, and the editor's grease pencil says which are done.

## Colors

- **Sheet #0e0e0d and film #1d1c1a:** black photographic paper and the strips on it.
- **Caption #e6e3da:** the light part of a print.
- **Amber #f0a83a:** edge printing on the film.
- **Primary #ff5a3c:** grease pencil, used for marks only.
- **Desk #d8d5cd:** the light table.

## Typography

**Permanent Marker** for what was written by hand on the sheet. **IBM Plex Mono** for edge numbers, times and captions.

## Layout

Title and date in pencil top left, filters top right, a white tape label for new tasks, then the strips: 4 frames on desktop, 3 on a tablet, 2 on a phone, with no gap inside a strip. A frame from top: sprocket holes, edge number, tag and time, photo, caption, mark and delete, sprocket holes.

## Shapes

Square frames and sprocket holes. The only round forms are the hand drawn rings.

## Components

- **Photo:** four flat scenes drawn in inline SVG, repeating so neighbours differ.
- **Mark (checkbox):** an empty circle labelled mark. Done: red tick labelled printed, and a loose ring round the photo.
- **Meter:** a red pencil stroke over tick marks.
- **Filters:** the pressed one is circled in red.

## Do's and Don'ts

- Do keep strips continuous.
- Do use red only as a pencil mark.
- Don't let the ring cross the caption.
- Don't hide the edge numbers.
