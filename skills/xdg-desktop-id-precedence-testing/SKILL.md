---
name: xdg-desktop-id-precedence-testing
description: "Resolve one desktop file ID across saved application-directory inventories and report same-layer aliases."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [desktop, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# XDG Desktop File ID Precedence Testing

## Overview

Resolve one desktop file ID across saved application-directory inventories and report same-layer aliases. Interpret findings within the stated evidence profile.

## When to Use

- Use when a host shows the wrong launcher because two packages expose the same desktop file ID.
- Choose `xdg-mime-default-handler-resolution-testing` if the question is which desktop ID handles a file type by default.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply desktop_id, layers in effective highest-to-lowest order with paths relative to applications, and observed as layer and path or null.

### 2. Evaluate the records

Convert relative separators to hyphens, compare the ID in priority order and surface an undefined same-layer choice.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a host shows the wrong launcher because two packages expose the same desktop file ID.

tools/studio.desktop and tools-studio.desktop in the same layer produce desktop_id_collision_in_layer. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not discover host data directories, load .desktop contents or interpret Hidden and NoDisplay.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Desktop Entry Specification 1.5 naming](https://specifications.freedesktop.org/desktop-entry/1.5/file-naming.html)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
