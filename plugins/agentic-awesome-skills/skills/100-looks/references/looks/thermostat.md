---
version: alpha
name: Thermostat
description: A to-do app built around a round wall thermostat. The dial shows how many tasks are open and its ring fills as they are finished.
colors:
  primary: "#a8480c"
  on-primary: "#f7f4ea"
  surface: "#d9d5c9"
  face: "#f7f4ea"
  ink: "#23211d"
  muted: "#57534a"
  glow: "#f08a24"
typography:
  reading:
    fontFamily: Jost
    fontSize: 128px
    fontWeight: 300
    lineHeight: 1
    letterSpacing: -0.04em
  time:
    fontFamily: Jost
    fontSize: 30px
    fontWeight: 300
    lineHeight: 1
  body:
    fontFamily: Jost
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.25
  label:
    fontFamily: Jost
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.24em
rounded:
  panel: 20px
  full: 9999px
spacing:
  sm: 8px
  md: 16px
  lg: 48px
  dial: 500px
components:
  dial:
    backgroundColor: "{colors.face}"
    textColor: "{colors.ink}"
    typography: "{typography.reading}"
    size: "500px"
    rounded: "{rounded.full}"
  programme:
    backgroundColor: "{colors.face}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.panel}"
  pressed-filter:
    backgroundColor: "{colors.face}"
    textColor: "{colors.primary}"
  wall:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  ring-lit:
    backgroundColor: "{colors.glow}"
    textColor: "{colors.ink}"
  del-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-primary}"
  pointer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
---

## Overview

A round dial thermostat on a papered wall. The device shows one large number, so the screen does too, with the day's programme beside it.

Personality: calm, mid century.

## Colors

- **Glow `#f08a24`:** lit part of the ring and the heating lamps.
- **Primary `#a8480c`:** pointer, pressed filter and focus.
- **Face `#f7f4ea`** on **surface `#d9d5c9`** wallpaper.
- A brass gradient ring frames the dial.

## Typography

Jost throughout: light and very large for the reading and times, spaced capitals for labels.

## Layout

Two columns: a 500px dial on the left; add form, filters, programme and footer on the right. On a phone the dial is scaled down and sits on top.

## Shapes

Circles and pills. The programme is one rounded panel.

## Components

- **Meter:** a 270 degree ring of ticks with a pointer that turns with progress.
- **Checkbox:** a round push button with an orange lamp; done turns the lamp off.
- **Done row:** struck through and tagged "off".
- **Add:** a round knob button.

## Do's and Don'ts

- Do keep the dial the biggest thing on the page.
- Do use the lamp as the done state.
- Don't add a second progress bar.
- Don't use pure white or pure black.
