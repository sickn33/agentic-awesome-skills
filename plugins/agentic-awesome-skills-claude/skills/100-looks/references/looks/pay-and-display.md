---
version: alpha
name: Pay and Display
description: A to-do app as a thermal parking slip hanging from the slot of a pay-and-display machine. The machine holds the controls and the slip holds the information.
colors:
  primary: "#14468c"
  on-primary: "#ffffff"
  surface: "#f7f6f1"
  on-surface: "#26262b"
  muted: "#54545c"
  steel: "#b9bfc4"
  panel: "#2f3a44"
  go: "#1f7a3a"
  stop: "#a3231b"
  signal: "#f4c21f"
  keypad: "#e7eaec"
  lcd: "#cfe3c4"
  lcd-ink: "#16240f"
  backdrop: "#6f7a80"
typography:
  count:
    fontFamily: Archivo Narrow
    fontSize: 76px
    fontWeight: 700
    lineHeight: 0.9
  heading:
    fontFamily: Archivo Narrow
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.3em
  time:
    fontFamily: Archivo Narrow
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: Courier Prime
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.2
  label:
    fontFamily: Archivo Narrow
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.14em
rounded:
  none: 0px
  key: 10px
  pill: 30px
spacing:
  xs: 6px
  sm: 10px
  md: 14px
  lg: 24px
  slip-width: 430px
  machine-width: 344px
components:
  slip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    width: "{spacing.slip-width}"
  slip-muted:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  machine:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.on-surface}"
  sign:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
  entry-box:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
  entry-screen:
    backgroundColor: "{colors.lcd}"
    textColor: "{colors.lcd-ink}"
    typography: "{typography.body}"
    height: 44px
  add-button:
    backgroundColor: "{colors.go}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 52px
  filter-key:
    backgroundColor: "{colors.keypad}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    rounded: "{rounded.key}"
    height: 56px
  filter-key-pressed:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    height: 56px
  clear-button:
    backgroundColor: "{colors.stop}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 46px
  used-tag:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.body}"
  backdrop:
    backgroundColor: "{colors.backdrop}"
---

## Overview

The object is a short-stay parking ticket and the machine that prints it. A slip is read for one large figure and a time, so the number of open tasks is printed large and each task carries its time as the biggest thing on its line. Everything you press is on the machine; everything you read is on the slip.

## Colors

- **Primary `#14468c`:** the blue parking sign at the top of the machine.
- **Surface `#f7f6f1` and on-surface `#26262b`:** thermal paper and its single black ink.
- **Muted `#54545c`:** row numbers, bay codes, done rows.
- **Go `#1f7a3a`, stop `#a3231b`, signal `#f4c21f`:** the Add, Clear and pressed filter buttons, as on a real machine.
- **Steel, panel, keypad, lcd, backdrop:** the machine body, its entry box, its keys, its green screen and the pavement behind.

## Typography

**Courier Prime** prints the slip. **Archivo Narrow** is the condensed sign lettering: the 76px count, the 30px times, the spaced title and the button labels.

## Layout

Two columns, `344px` machine and `430px` slip with a `48px` gap. The slip starts in a black slot and runs down. A task is two printed lines: name above, number and bay below, with the time spanning both on the right. Under 880px the slip comes first and the machine sits below it.

## Shapes

Paper is square with a zigzag torn bottom edge. Machine buttons are round or heavily rounded and stand on a 4px solid edge that collapses when pressed.

## Components

- **Count:** 76px figure between two 3px rules.
- **Meter:** a printed bar code; bars turn black for the finished share.
- **Checkbox:** an open ring; done is a punched hole.
- **Done row:** name and time struck through, bay code reversed to white on black with the word used.
- **Footer:** Clear done button, small print and a card slot.

## Do's and Don'ts

- Do keep the slip in one ink.
- Do make the time the largest item in a row.
- Don't put controls on the slip.
- Don't round the paper or give rows card shadows.
