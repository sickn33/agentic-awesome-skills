---
version: alpha
name: Origami Sheet
description: A to-do app printed as a folding instruction sheet. Each task is a numbered step with a fold diagram and a finished step shows the folded paper.
colors:
  primary: "#b8321f"
  on-primary: "#ffffff"
  surface: "#fbf8f1"
  ink: "#1f2430"
  muted: "#565b68"
  paper: "#e4573d"
  step-done: "#f08670"
  line: "#c9c2b2"
  table: "#56687a"
typography:
  display:
    fontFamily: Zen Kaku Gothic New
    fontSize: 72px
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: -0.02em
  step:
    fontFamily: Zen Kaku Gothic New
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  label:
    fontFamily: Zen Kaku Gothic New
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
rounded:
  none: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  diagram: 136px
  columns: 4
  columns-phone: 2
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.step}"
  small-print:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  count:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  del-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  step-number-done:
    backgroundColor: "{colors.step-done}"
    textColor: "{colors.ink}"
  folded-side:
    backgroundColor: "{colors.paper}"
  rule:
    backgroundColor: "{colors.line}"
    textColor: "{colors.ink}"
  table:
    backgroundColor: "{colors.table}"
    textColor: "{colors.on-primary}"
---

## Overview

Folding instructions are a grid of numbered steps, each with a square drawing, a key to the line types and a short caption.

Personality: quiet, precise.

## Colors

- **Ink `#1f2430`** on **surface `#fbf8f1`**.
- **Primary `#b8321f`:** fold arrows and count.
- **Paper `#e4573d`:** the coloured side shown after a fold.

## Typography

Zen Kaku Gothic New: heavy for title and numbers, bold captions.

## Layout

Title and fold key on top, add form and filters on one line, then steps in four ruled columns, two on a phone. Each cell reads number, diagram, caption, time and tag.

## Shapes

Squares and ruled cells. Step numbers are filled circles. Valley folds are dashed, mountain folds are dot and dash.

## Components

- **Checkbox:** the diagram itself. Six fold drawings are used in turn.
- **Done step:** half the square turns to the coloured side with a tick, caption struck through.
- **Add button:** an arrow shape.
- **Meter:** a thin bar in the paper colour.

## Do's and Don'ts

- Do keep the key for both line types.
- Do keep every diagram square.
- Don't lay the steps out as one column on desktop.
- Don't use shadows between steps.
