---
version: alpha
name: Dot Matrix
description: Continuous fanfold printer paper. A green bar report with tractor feed holes down both edges, everything printed in dot matrix capitals on a fixed line pitch, and finished items ticked and crossed out by hand in red pen.
colors:
  primary: "#20242e"
  on-primary: "#fbfaf2"
  paper: "#fbfaf2"
  bar: "#d3ead0"
  faded: "#4c5361"
  pen: "#c21d2b"
  desk: "#34322e"
  perforation: "#b9b7a8"
  focus: "#0a3fb5"
typography:
  banner:
    fontFamily: Doto
    fontSize: 150px
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: -0.02em
  print:
    fontFamily: Doto
    fontSize: 20px
    fontWeight: 900
    lineHeight: 1.5
  print-phone:
    fontFamily: Doto
    fontSize: 17px
    fontWeight: 900
    lineHeight: 1.76
rounded:
  none: 0px
  hole: 9999px
spacing:
  line: 30px
  bar: 90px
  strip: 44px
  hole-pitch: 45px
  margin: 28px
  char: 1ch
components:
  desk:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.on-primary}"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.print}"
    rounded: "{rounded.none}"
    width: 940px
  green-bar:
    backgroundColor: "{colors.bar}"
    textColor: "{colors.primary}"
    height: 90px
  tractor-strip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.perforation}"
    width: 44px
  banner-title:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.banner}"
    height: 120px
  print-line:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    height: 30px
  print-line-done:
    backgroundColor: "{colors.bar}"
    textColor: "{colors.faded}"
  pen-mark:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.pen}"
  dotted-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    height: 30px
    padding: 0 1ch
  dotted-button-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.on-primary}"
    width: 3px
---

## Overview

This look follows a real object: fanfold computer paper from a dot matrix printer, the kind called green bar. The screen is one long sheet lying on a dark desk and running off the top and bottom. Both edges carry a strip of round tractor feed holes behind a dotted tear line. Across the sheet, pale green bands three lines tall alternate with white bands three lines tall, whatever is printed on them. The app is the printout: a job header, a banner title four lines tall, a report with one line per item. Two hands made this page: the printer in blue-black dots, and a person with a red pen who ticks and crosses out finished lines.

## Colors

- **Paper (#fbfaf2):** slightly warm white stock.
- **Bar (#d3ead0):** the printed green band. Decorative and structural; it does not mark state.
- **Primary (#20242e):** ribbon ink, blue-black. All printed characters. **On-primary** is paper showing through a solid inked block.
- **Faded (#4c5361):** a tired ribbon. Finished lines, form dots, the delete mark.
- **Pen (#c21d2b):** red ballpoint. Only for marks a person makes: the tick, the line through finished text, hover on a tick position.
- **Desk (#34322e)**, **perforation (#b9b7a8)**, **focus (#0a3fb5).**

## Typography

One face: **Doto 900**, built from separate dots, all capitals, 20px on a 30px line (17px on phones, same line). The title uses the same dots at 150px so each dot is the size of a pea, like a banner program. Nothing is bold or italic; the weight never changes. Numbers print with leading zeros (01., 02., 029 PCT).

## Layout

A sheet up to 940px wide, centred. Left and right 44px are tractor strips; text starts 28px inside them. Everything sits on a 30px line pitch and every block is a whole number of lines tall, so text always lands on the bars correctly. Bars are painted on the sheet itself with a 180px period (90 green, 90 white) and stop at the tear lines. Order: job line (job number, date, page number); banner; counter line with a character meter at the right; the entry line; the view line; the report; a dotted rule; the last line. A report line is a grid in character units: 4ch number, 5ch tick position, text, 7ch time, 8ch tag starting with an asterisk, then delete. On phones each item takes two lines: tick and text, then number, time and tag.

## Shapes

No rounded corners on anything printed. The only circles are the feed holes, 14px across every 45px, showing the desk through them. Rules are rows of dots (2px dotted), a double dotted rule after a heading. The fold between sheets is one dashed line across the full width including the strips. The pen tick is a loose hand-drawn curve that leaves its box.

## Components

- **Print line (row):** plain capitals on whichever bar falls behind it. No row borders.
- **Tick position (checkbox):** printed `( )`. Checked: a red pen tick, larger than the brackets and slightly off, drawn as an inline SVG path; the text fades and gets a 2px red pen line through it.
- **Meter:** square brackets with 24 character places: `#` for the done share, `.` for the rest, with the percentage printed beside the counter.
- **Entry line (add form):** the label and a colon, then a row of printed dots to write on, then a dotted box button.
- **Dotted buttons:** 2px dotted outline, 30px tall. Pressed or chosen: solid ink block with paper-coloured letters.
- **Delete:** a small faded x at the line end; red block on hover.
- **Focus:** 3px blue outline.

## Do's and Don'ts

- Do keep every height a multiple of the 30px line.
- Do let the green bars run behind content at their own rhythm; don't tie bar colour to rows or state.
- Do keep red for hand marks only; never print in red.
- Do keep the tractor strips and holes on both edges at every width.
- Don't use a second typeface, lower case, bold or italics.
- Don't add cards, shadows or rounded boxes on the paper.
