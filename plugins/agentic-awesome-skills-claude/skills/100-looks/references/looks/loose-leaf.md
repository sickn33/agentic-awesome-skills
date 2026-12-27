---
version: alpha
name: Loose Leaf
description: A sheet of loose-leaf paper with a red margin and three punched holes. Everything is handwritten in ballpoint on a 36px ruled baseline; ticks live in the margin and tags are highlighter strokes.
colors:
  primary: "#1c3a9e"
  paper: "#fdfcf6"
  rule: "#9dbde6"
  margin-line: "#e58f8f"
  faded: "#4d61a6"
  pencil: "#555555"
  red-pen: "#c0262d"
  desk: "#7b5a3c"
  highlight-yellow: "#fff07a"
  highlight-pink: "#ffc4de"
  highlight-green: "#c9f2a8"
  highlight-orange: "#ffd596"
  highlight-blue: "#bfe6ff"
  focus: "#0a0a0a"
typography:
  title:
    fontFamily: Kalam
    fontSize: 56px
    fontWeight: 700
    lineHeight: 72px
  body:
    fontFamily: Kalam
    fontSize: 23px
    fontWeight: 400
    lineHeight: 36px
  subhead:
    fontFamily: Kalam
    fontSize: 27px
    fontWeight: 700
    lineHeight: 36px
  small:
    fontFamily: Kalam
    fontSize: 19px
    fontWeight: 400
    lineHeight: 36px
rounded:
  none: 0px
  sm: 3px
  paper: 2px
spacing:
  line: 36px
  double-line: 72px
  margin: 108px
  gutter: 16px
  gap: 12px
  hole: 24px
components:
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.paper}"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.paper}"
  sheet-rules:
    backgroundColor: "{colors.rule}"
    textColor: "{colors.focus}"
    height: 1px
  sheet-margin:
    backgroundColor: "{colors.margin-line}"
    textColor: "{colors.focus}"
    width: 2px
  title:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
  subhead:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.subhead}"
  row-done:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.faded}"
    typography: "{typography.body}"
  time:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.pencil}"
    typography: "{typography.small}"
  circled-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red-pen}"
    height: 30px
  tag-home:
    backgroundColor: "{colors.highlight-yellow}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
  tag-family:
    backgroundColor: "{colors.highlight-pink}"
    textColor: "{colors.primary}"
  tag-town:
    backgroundColor: "{colors.highlight-green}"
    textColor: "{colors.primary}"
  tag-fun:
    backgroundColor: "{colors.highlight-orange}"
    textColor: "{colors.primary}"
  tag-new:
    backgroundColor: "{colors.highlight-blue}"
    textColor: "{colors.primary}"
---

## Overview

This look follows a real object: one sheet of loose-leaf filler paper, the kind with three punched holes, a red margin line and pale blue rules, lying on a wooden desk. The whole app is written on that one sheet the way a student would write it: date in the top right corner, title on the first lines with a ruler-drawn red underline, a numbered list down the page, ticks in the margin.

The mood is casual and personal. The only "interface" is handwriting and pen marks. There are no cards, no panels and no filled buttons.

## Colors

- **Primary (#1c3a9e):** blue ballpoint. All main writing.
- **Paper (#fdfcf6):** the sheet.
- **Rule (#9dbde6):** the horizontal rules, 1px, one every 36px.
- **Margin line (#e58f8f):** the vertical red margin, 2px, 108px from the left edge.
- **Faded (#4d61a6):** crossed-out writing on done rows.
- **Pencil (#555555):** secondary notes: times, the placeholder, the footnote, empty tick boxes.
- **Red pen (#c0262d):** every action and every mark of completion: the circled Add, the circle round the active filter, ticks, the delete cross, the title underline.
- **Desk (#7b5a3c):** the wood behind the sheet; also the colour seen through the holes.
- **Highlighters:** yellow, pink, green, orange and blue strokes behind tag words, one colour per tag.
- **Focus (#0a0a0a):** a black 3px focus ring.

## Typography

One family, Kalam, because a sheet has one writer. Size and weight do the work: 56px bold for the title, 27px bold for the list heading, 23px for body, 19px for pencil notes. Line height is always 36px (72px for the title) so that every baseline lands on a rule.

## Layout

The sheet is up to 840px wide, centred, turned by -0.4 degrees, and at least as tall as the window. The rules are a repeating background with a 36px period, and every block is a whole number of lines tall: head 72px (blank, as on real paper), title 72px, one empty line, counter line, empty line, form line, filter line, empty line, heading, one line per row. Nothing has vertical padding or borders that would push text off the rules.

Content starts 16px right of the margin line. The margin itself is used: each row's tick box sits in it, left of the red line. Row parts run left to right as: number with a full stop, task, time in pencil, highlighted tag, red cross.

On a phone the margin narrows to 50px, the sheet is not turned, and time and tag drop to the line under the task.

## Shapes

Hand-drawn, never geometric. Circled words use an uneven ellipse (`border-radius: 50% / 58% 48% 60% 46%`) turned by 2 to 3 degrees. Boxes use a wobbly radius (`255px 18px 225px 18px / 18px 225px 18px 255px`). The three holes are 24px circles cut with radial gradients, and one has a white reinforcement ring stuck over it. No drop shadows inside the sheet; the sheet itself casts one on the desk.

## Components

- **Tally:** progress is a row of slanted tally strokes, one per task, 11px apart. Grey pencil strokes for all tasks, blue pen strokes over the first ones for those done.
- **New task line:** bold label with a colon, an input with no border (the rule is its line), and the word "Add" circled in red pen.
- **Filters:** three plain words after a pencil "Show:". The active one is circled in red.
- **Row:** one ruled line. Tick box in the margin, then `1.` and the task in pen.
- **Done:** a large red tick over the margin box and a 2px pen line through the task text.
- **Tag:** the word with a highlighter stroke behind it covering the middle 58% of the line height, turned by -1 degree.
- **Clear done:** red pen words in a wobbly red box.

## Do's and Don'ts

- Do keep every text baseline on a rule; set heights in multiples of 36px.
- Do put marks of completion in the margin, in red.
- Do keep the margin line running the full height of the sheet.
- Don't draw cards, filled buttons, or input boxes.
- Don't use more than one handwriting font.
- Don't use red for body text; red is for marks and actions only.
