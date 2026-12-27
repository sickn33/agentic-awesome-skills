---
version: alpha
name: Telegram
description: A to-do list laid out as a telegram form, one frame of printed boxes on buff paper, with every task typed on white paper strips glued a little crooked onto the message lines.
colors:
  primary: "#1b3564"
  secondary: "#1d1b19"
  tertiary: "#b3231a"
  neutral: "#e8d7a0"
  surface: "#e8d7a0"
  on-surface: "#1b3564"
  strip: "#fbf8ec"
  strip-aged: "#f4ecd4"
  typed-faded: "#57524b"
  tape: "#f1dfc9"
  blotter: "#1e3a33"
typography:
  form-heading:
    fontFamily: Archivo
    fontSize: 62px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.22em
  form-caption:
    fontFamily: Archivo
    fontSize: 11px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.2em
  form-button:
    fontFamily: Archivo
    fontSize: 13px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.2em
  typed:
    fontFamily: Special Elite
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: 0.03em
  typed-figure:
    fontFamily: Special Elite
    fontSize: 58px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 7px
  md: 12px
  lg: 16px
  xl: 30px
  frame-line: 2px
  message-line: 58px
  strip-step: 9px
components:
  form:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    padding: "{spacing.xl}"
    rounded: "{rounded.none}"
  form-heading:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.form-heading}"
  strip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.secondary}"
    typography: "{typography.typed}"
    padding: 7px 12px 3px
  strip-done:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.typed-faded}"
  strip-tag:
    backgroundColor: "{colors.strip-aged}"
    textColor: "{colors.secondary}"
    typography: "{typography.typed}"
  count-strip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.secondary}"
    typography: "{typography.typed-figure}"
  tick-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    size: 22px
  tick-box-crossed:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tertiary}"
  service-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.form-button}"
    height: 46px
  input-strip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.secondary}"
    typography: "{typography.typed}"
    height: 38px
  button-solid:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    typography: "{typography.form-button}"
    height: 38px
  button-solid-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  punched-tape:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.secondary}"
    height: 34px
  caption:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.form-caption}"
  blotter:
    backgroundColor: "{colors.blotter}"
    textColor: "{colors.neutral}"
---

## Overview

This look follows a delivered telegram: a printed form on buff paper where the message is not written but typed on narrow white paper strips, cut to the length of the words and glued onto the form's lines. The form is one frame of boxes that share their lines, like a printed table. Anything the office printed is dark blue and flat. Anything the machine typed sits on a white strip, in capitals, slightly crooked, with a small shadow. A length of punched paper tape lies across the head of the form as the progress meter. Terse, mechanical, urgent.

## Colors

- **Form buff (#e8d7a0):** the paper, with faint horizontal fibre lines.
- **Form blue (#1b3564):** every printed line, caption, heading and solid button.
- **Strip white (#fbf8ec):** the pasted strips; the only light surface. Tags use a slightly aged strip (#f4ecd4).
- **Typed black (#1d1b19):** typewriter text and the punched holes. Done text fades to #57524b.
- **Crayon red (#b3231a):** only for done: the cross in the tick box and the strike through the strip. Also the focus ring.
- **Tape (#f1dfc9):** the pink-buff punched tape.
- **Blotter (#1e3a33):** dark green desk behind the form.

## Typography

**Archivo** at weight 800, upper case, spaced 0.2em, is the printed form: a 62px heading between double rules, 11px captions, 13px buttons. **Special Elite** is the typewriter: 19px capitals on strips, 58px for the count figure. Typed text never sits directly on the buff paper; it is always on a strip. Printed text never sits on a strip.

## Layout

A single column, 900px, built as one frame with 2px lines. From top: a head row of three boxes (date strips, heading, count strip), the tape lying over the lower head line and sticking out 10px on both sides, the add row, a row of three equal class-of-service boxes for the filters, the message area, and a foot row. In the message area each task takes one 58px printed line. A narrow ruled margin on the left holds the tick box and the printed line number. The text strip starts at a different indent on each line (steps of 9px) and is rotated by about one degree; the time and tag are two separate short strips pushed to the right end of the line. On a phone the time and tag strips drop under the text strip and the line grows to 88px.

## Shapes

All corners are square. Strips are plain rectangles as wide as their words, never full width. Rotation is the shape language: strips between minus 1.4 and plus 1.1 degrees, the form itself dead straight. Shadows exist only under strips and tape (1px, tight).

## Components

- **Strip (task text, time, tag, date, count):** white rectangle, typed capitals, 7px top, 12px side and 3px bottom padding to centre the typewriter face, 1 to 2px shadow.
- **Done strip:** faded type with a 3.5px red crayon strike.
- **Tick box:** 22px printed square in the margin, in a target at least 36px wide and 40px tall; when done, two thick red crayon strokes cross it and overshoot the box.
- **Class-of-service boxes (filters):** three equal cells, each with a 20px printed square and a caption; the pressed cell is tinted and has a typed X in its square.
- **Input strip (add):** a long blank strip to type on, with a printed caption before it and a solid blue button after it.
- **Punched tape (meter):** a strip with a row of small feed holes along its whole length and larger data holes punched only as far as the done share.
- **Solid button:** blue block with buff capitals; inverts to an outline on hover.

## Do's and Don'ts

- Do give every piece of data its own strip, cut to its length.
- Do vary indent and rotation from line to line; equal strips look like table cells.
- Do keep all form lines joined in one frame.
- Don't round any corner.
- Don't use red for anything except done marks and focus.
- Don't set typed text in lower case or printed text on a strip.
- Do keep a 3px red focus ring on every control.
