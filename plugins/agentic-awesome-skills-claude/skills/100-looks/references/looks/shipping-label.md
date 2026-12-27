---
version: alpha
name: Shipping Label
description: A parcel shipping label on cardboard. Each task is a boxed segment led by a large routing time, with a barcode and a receipt box, and delivered ones are stamped.
colors:
  primary: "#0c0c0c"
  surface: "#ffffff"
  kraft: "#b08a5a"
  stamp: "#b3200f"
  scanned: "#666666"
  muted: "#555555"
  focus: "#ff9d1c"
typography:
  service:
    fontFamily: Archivo Narrow
    fontSize: 140px
    fontWeight: 700
    lineHeight: 1
  routing:
    fontFamily: Archivo Narrow
    fontSize: 52px
    fontWeight: 700
    lineHeight: 1
  display:
    fontFamily: Archivo Narrow
    fontSize: 66px
    fontWeight: 700
    lineHeight: 0.95
  address:
    fontFamily: Archivo Narrow
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.15
  label:
    fontFamily: Archivo Narrow
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: 0.1em
rounded:
  none: 0px
  label: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  rule: 4px
  label: 720px
components:
  label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.address}"
    rounded: "{rounded.label}"
    width: 720px
  cardboard:
    backgroundColor: "{colors.kraft}"
    textColor: "{colors.primary}"
  service-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.service}"
  title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  count:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
  routing:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.routing}"
  routing-done:
    backgroundColor: "{colors.scanned}"
    textColor: "{colors.surface}"
    typography: "{typography.routing}"
  address-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.address}"
  stamp:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.stamp}"
    typography: "{typography.label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: 50px
  filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    height: 40px
  filter-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
  focus-ring:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.primary}"
---

## Overview

This look follows the label stuck on a parcel: black thermal print on white, heavy rules that box every field, one huge service letter and barcodes. A task is a package, and its time is the routing code, so the time is the largest thing in each segment.

## Colors

Black on white, on a cardboard ground. Grey marks a scanned-out routing box. The only colour is the red delivery stamp. Focus is an orange halo.

## Typography

**Archivo Narrow** for all print, mostly bold capitals. **Libre Barcode 128** sets one decorative barcode line in the footer.

## Layout

One label up to 720px wide. Header with a service letter box, ship date and title, and a black count block; a barcode progress strip; the order line; three equal filter cells; then the segments. Each segment has a 168px routing column, the address column, and a 76px receipt column. On a phone the routing time moves above the task name.

## Shapes

4px rules around every field, 2px between minor cells, square corners inside, rounded corners only on the label stock.

## Components

- **Receipt box (checkbox):** an empty square under which "RECV" is printed; filled black with a white tick when done.
- **Progress:** a barcode that grows across a faint strip.
- **Delivered segment:** routing box turns grey, name struck, a red double-ruled DELIVERED stamp lands where the barcode was.

## Do's and Don'ts

- Do keep every field inside a ruled box.
- Do let the time be far larger than the task name.
- Don't add shadows or tints inside the label.
- Don't use red for anything but the stamp.
