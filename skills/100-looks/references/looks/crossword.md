---
version: alpha
name: Newspaper Crossword
description: A to-do app as a newspaper crossword. Tasks are clues split into Across and Down, each with a four-square answer filled with DONE, and the grid gets its letters as the day is solved.
colors:
  primary: "#1b1b1b"
  surface: "#efece1"
  paper_white: "#fdfbf4"
  muted: "#4f4d47"
  pen: "#2c4a8c"
  highlight: "#ffe58a"
  table: "#6f7a75"
typography:
  masthead:
    fontFamily: Old Standard TT
    fontSize: 66px
    fontWeight: 700
    lineHeight: 1.1
  clue:
    fontFamily: Old Standard TT
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.25
  section:
    fontFamily: Libre Franklin
    fontSize: 14px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.2em
  number:
    fontFamily: Libre Franklin
    fontSize: 18px
    fontWeight: 800
    lineHeight: 1.3
  meta:
    fontFamily: Old Standard TT
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  square: 40px
  grid: 280px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.masthead}"
    padding: 32px
  clue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.clue}"
  clue-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  answer:
    backgroundColor: "{colors.paper_white}"
    textColor: "{colors.pen}"
    height: 28px
  answer-hover:
    backgroundColor: "{colors.highlight}"
    textColor: "{colors.primary}"
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    height: 32px
  grid-black:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper_white}"
    size: 280px
  table:
    backgroundColor: "{colors.table}"
---

## Overview

This look is the puzzle corner of a newspaper: a masthead between rules, a black and white grid and two columns of numbered clues. A task is a clue, and you solve it by writing the answer in.

Personality: sober, sharp, playful in one spot.

## Colors

- **Primary `#1b1b1b`** print on **surface `#efece1`** newsprint.
- **Paper white `#fdfbf4`** open squares. **Pen `#2c4a8c`** written letters.
- **Highlight `#ffe58a`** hover. **Muted `#4f4d47`** solved clues. **Table `#6f7a75`** behind.

## Typography

**Old Standard TT** for masthead and clues. **Libre Franklin** heavy for numbers, column heads and controls.

## Layout

A full-width masthead, then a 280px column (grid, count, add box) and a clue area divided by a column rule. Odd numbered tasks fall under Across and even ones under Down. Under 820px there is one column and one clue list.

## Shapes

Everything is square. Rules do the work: single, double and a 3px line under column heads.

## Components

- **Grid:** a small invented crossword drawn as inline SVG. A second SVG of letters is revealed by width in step with `--part`.
- **Answer:** the checkbox is four squares; done writes D, O, N, E in blue.
- **Done clue:** struck and greyed.

## Do's and Don'ts

- Do keep the grid black and white.
- Do keep answers in the pen colour, never the print colour.
- Don't add cards or shadows inside the page.
- Don't try to fit task text into the grid.
