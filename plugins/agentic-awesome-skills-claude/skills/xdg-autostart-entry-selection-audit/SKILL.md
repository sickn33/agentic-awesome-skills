---
name: xdg-autostart-entry-selection-audit
description: "Compare captured session autostart selection against precedence, Hidden, desktop allow or deny lists and TryExec evidence."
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

# XDG Autostart Entry Selection Audit

## Overview

Compare captured session autostart selection against precedence, Hidden, desktop allow or deny lists and TryExec evidence. Interpret findings within the stated evidence profile.

## When to Use

- Use when a per-user entry should suppress a system launcher or an app starts in the wrong desktop session.
- Choose `xdg-desktop-id-precedence-testing` if the wrong application launcher wins during ordinary desktop lookup.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply layers for one filename in preference order with null for absent entries. Each entry gives hidden, only_show_in, not_show_in, try_exec_required and try_exec_found. Also supply desktops and observed_start.

### 2. Evaluate the records

Consider the first present entry. Apply suppression and the single desktop list and use the saved TryExec result only when needed.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a per-user entry should suppress a system launcher or an app starts in the wrong desktop session.

A per-user Hidden override blocks the lower-priority system autostart entry. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not read user session configuration, inspect PATH or trigger autostart. Desktop-private extensions and managed session rules are outside scope.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Desktop Application Autostart Specification 0.5](https://specifications.freedesktop.org/autostart/0.5/)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
