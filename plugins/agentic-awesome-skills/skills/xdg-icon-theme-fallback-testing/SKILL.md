---
name: xdg-icon-theme-fallback-testing
description: "Check icon choice across captured theme inheritance, size candidates and hicolor fallback for one requested icon."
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

# XDG Icon Theme Fallback Testing

## Overview

Check icon choice across captured theme inheritance, size candidates and hicolor fallback for one requested icon. Interpret findings within the stated evidence profile.

## When to Use

- Use when a staged app picks an inherited icon even though the active theme supplies a different-sized copy.
- Choose `xdg-desktop-entry-localized-key-resolution-testing` if the unexpected icon name comes from a localized entry key.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply start, requested_size, a bounded themes map, and observed icon ID or null. Each theme has ordered parents and candidates with id, min and max for the requested icon name.

### 2. Evaluate the records

Choose a matching or nearest supported size in the current theme before walking its parents. Use the declared hicolor fallback for this fixture profile.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a staged app picks an inherited icon even though the active theme supplies a different-sized copy.

A 16px requested icon candidate in the selected theme can win over an inherited 32px candidate when the request is 32px. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Uses scale 1 and precomputed supported size intervals. Does not model unthemed search, format support, real desktop caches or ambiguous inheritance cycles.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Icon Theme Specification 0.13](https://specifications.freedesktop.org/icon-theme/0.13/)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
