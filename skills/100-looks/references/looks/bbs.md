---
version: alpha
name: Bulletin Board
description: A to-do app as the menu of a text mode bulletin board, with a block character banner, double line boxes, hotkey letters and a prompt.
colors:
  primary: "#55e6e6"
  on-primary: "#000000"
  screen: "#000000"
  text: "#c6c6c6"
  bright: "#ffffff"
  yellow: "#ffee55"
  green: "#5dff5d"
  magenta: "#ff7bff"
  blue: "#0000a8"
  dim: "#8c8c8c"
  alert: "#8a0000"
typography:
  banner:
    fontFamily: Menlo
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: IBM Plex Mono
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
  title:
    fontFamily: IBM Plex Mono
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.4
  small:
    fontFamily: IBM Plex Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: 0px
spacing:
  sm: 8px
  md: 16px
  row: 38px
  side: 248px
  page: 1000px
components:
  screen:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
  banner:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.primary}"
    typography: "{typography.banner}"
  menu-row:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.bright}"
    height: 38px
  menu-row-done:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.dim}"
  box-title:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.yellow}"
    typography: "{typography.title}"
  time:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.green}"
  tag:
    backgroundColor: "{colors.screen}"
    textColor: "{colors.magenta}"
  field:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.bright}"
    height: 34px
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: 34px
  status-bar:
    backgroundColor: "{colors.text}"
    textColor: "{colors.on-primary}"
  clear-command:
    backgroundColor: "{colors.text}"
    textColor: "{colors.alert}"
---

## Overview

This look is a dial-up board menu. Everything is **characters and boxes**: a block letter banner, a numbered menu with dot leaders, side boxes for caller stats and Show, a command prompt and a status bar.

## Colors

A fixed text mode palette: cyan frames and banner, yellow hotkeys, green times and marks, magenta tags, blue input field, grey status bar, dim finished rows.

## Typography

**IBM Plex Mono** on a 22px line. The banner is built from half block characters in a system monospace.

## Layout

Desktop: the menu box on the left, a 248px side column with caller stats and Show, the prompt and status bar across the bottom. On a phone the boxes stack above the menu and each task takes two lines.

## Shapes

4px double borders with the title set into the top line. No curves.

## Components

- **Checkbox:** [ ] and [X].
- **Meter:** green blocks over dim blocks inside caller stats.
- **Done row:** dim and struck through.
- **Filters:** underlined first letters; pressed is inverse video with a pointer.
- **Clear done:** shown as the ALT-C command.

## Do's and Don'ts

- Do keep to the text mode colours.
- Do mark state with characters and inverse video.
- Don't add shadows or rounded corners.
- Don't use a proportional font.
