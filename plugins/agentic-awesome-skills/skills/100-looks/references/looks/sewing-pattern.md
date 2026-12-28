---
version: alpha
name: Sewing Pattern
description: A sewing pattern envelope. The front carries line drawings and a count, the back lists each task as a numbered piece that is marked cut when done.
colors:
  primary: "#1c2b30"
  surface: "#f3e7cd"
  front: "#f9f1dd"
  red: "#a8341f"
  done: "#e5d6b4"
  muted: "#46555a"
  tape: "#ffe27a"
  cutting-mat: "#869890"
typography:
  display:
    fontFamily: Bodoni Moda
    fontSize: 84px
    fontWeight: 800
    lineHeight: 0.92
  piece:
    fontFamily: Bodoni Moda
    fontSize: 22px
    fontWeight: 800
    lineHeight: 1
  body:
    fontFamily: Jost
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.35
  label:
    fontFamily: Jost
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.2em
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 28px
  front: 360px
  row: 56px
components:
  front-panel:
    backgroundColor: "{colors.front}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    width: 360px
  title:
    backgroundColor: "{colors.front}"
    textColor: "{colors.red}"
    typography: "{typography.display}"
  table:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
  table-head:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.front}"
    typography: "{typography.label}"
  piece-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.piece}"
  category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  row-done:
    backgroundColor: "{colors.done}"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    height: 56px
  cut-mark:
    backgroundColor: "{colors.red}"
    textColor: "{colors.front}"
    rounded: "{rounded.none}"
    size: 30px
  measuring-tape:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.primary}"
    height: 22px
  mat:
    backgroundColor: "{colors.cutting-mat}"
    textColor: "{colors.primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.front}"
    typography: "{typography.label}"
    height: 42px
---

## Overview

This look follows a paper pattern envelope from a sewing shop. The front sells the garment with a name and two drawings, the back is a plain table of pieces. Tasks are pattern pieces.

## Colors

Tissue cream, one dark ink and one brick red. A yellow tape measure shows progress. The envelope lies on a grey green cutting mat.

## Typography

**Bodoni Moda** for the title and the large numbers, **Jost** for the table and labels.

## Layout

Two panels side by side: a 360px front with date, title, front and back drawings, count and tape measure; a back with the order line, tabs and the piece table. Columns are piece number, task, category, time, cut box. Under 860px the front sits on top as a short header with the drawings beside the title.

## Shapes

Square corners, ruled table, a triple rule where the envelope folds, dashed lines for anything still to be cut.

## Components

- **Cut box (checkbox):** a dashed square; red with scissors when done.
- **Done piece:** darker paper, dashed red strike and the word "cut".
- **Drawings:** an original dress, front and back, drawn as inline SVG.

## Do's and Don'ts

- Do keep drawings on the front and the table on the back.
- Do number pieces down the left.
- Don't use photographs.
- Don't round corners.
