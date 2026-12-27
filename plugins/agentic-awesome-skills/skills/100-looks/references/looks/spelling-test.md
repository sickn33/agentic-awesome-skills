---
version: alpha
name: Spelling Test
description: A to-do app as a school spelling test marked in red pen. Tasks are numbered answers on ruled lines, red ticks in the margin mark them done, and the score is circled at the top.
colors:
  primary: "#c01e1e"
  surface: "#fbfaf4"
  pencil: "#33363b"
  muted: "#565d64"
  line: "#9fc3dc"
  margin: "#d4787f"
  desk: "#b88a55"
  focus: "#1b4fb4"
typography:
  title:
    fontFamily: Century Schoolbook
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1
  answer:
    fontFamily: Patrick Hand
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.05
  printed:
    fontFamily: Century Schoolbook
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.4
  red-pen:
    fontFamily: Caveat
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.05
  score:
    fontFamily: Caveat
    fontSize: 52px
    fontWeight: 700
    lineHeight: 1
rounded:
  none: 0px
  sm: 3px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 36px
  margin: 118px
  line: 52px
components:
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pencil}"
    width: 700px
  answer-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pencil}"
    typography: "{typography.answer}"
    height: 52px
  answer-line-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  score-circle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.score}"
    rounded: "{rounded.full}"
  add-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.pencil}"
    rounded: "{rounded.sm}"
    height: 34px
  add-button-hover:
    backgroundColor: "{colors.pencil}"
    textColor: "{colors.surface}"
  desk:
    backgroundColor: "{colors.desk}"
  ruled-line:
    backgroundColor: "{colors.line}"
  margin-line:
    backgroundColor: "{colors.margin}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.surface}"
---

## Overview

This look is the sheet a pupil gets back from the teacher. The printed parts are dry and school-like, the answers are in a child's hand, and the marks are red. A finished task is a correct answer and earns a tick; the score at the top counts them.

Personality: plain, earnest, a little proud.

## Colors

- **Primary `#c01e1e`:** the teacher's red pen: ticks, score, star, remarks.
- **Surface `#fbfaf4`:** test paper. **Line `#9fc3dc`** blue ruling, **margin `#d4787f`** red margin line.
- **Pencil `#33363b`:** answers and print. **Muted `#565d64`:** times, tags, marked answers.
- **Desk `#b88a55`** and **focus `#1b4fb4`**.

## Typography

**Century Schoolbook** (system, with TeX Gyre Schola and Georgia fallbacks) for print. **Patrick Hand** for pupil answers at 28px. **Caveat** bold for red pen.

## Layout

One 700px sheet, turned -0.4deg. A red margin line at 118px runs top to bottom. Header: date blank, title, count, with the circled score at top right. Then filter boxes, a printed instruction, the numbered lines, and after the last line one more line for adding. The teacher's remark closes the sheet. On a phone the margin narrows to 58px and time and tag drop under the answer.

## Shapes

Paper and lines are square. The only curves are the hand-drawn score circle and the dashed rings where a mark will go.

## Components

- **Checkbox:** a dashed red ring in the margin; done becomes a large red tick.
- **Score:** done over all, written large inside an uneven circle.
- **Filters:** printed tick boxes; the pressed one is crossed and underlined.
- **Star:** appears faintly and grows solid as the share of done tasks rises.

## Do's and Don'ts

- Do keep red for marking only.
- Do leave open answers unmarked rather than marking them wrong.
- Don't box the rows or add shadows.
- Don't set answers in the printed face.
