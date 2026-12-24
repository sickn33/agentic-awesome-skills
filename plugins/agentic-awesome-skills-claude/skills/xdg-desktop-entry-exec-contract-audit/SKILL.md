---
name: xdg-desktop-entry-exec-contract-audit
description: "Audit field-code placement and multiplicity in decoded Desktop Entry 1.5 Exec tokens before a launcher is released."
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

# XDG Desktop Entry Exec Contract Audit

## Overview

Audit field-code placement and multiplicity in decoded Desktop Entry 1.5 Exec tokens before a launcher is released. Interpret findings within the stated evidence profile.

## When to Use

- Use when a Linux launcher works from a terminal but mishandles the desktop's file or URL arguments.
- Choose `xdg-dbus-activation-identity-audit` if the launcher delegates activation to D-Bus.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply tokens as the decoded, ordered tokens of Exec before field-code substitutions. Supply quoted as indexes of tokens that were quoted in the original field.

### 2. Evaluate the records

Scan percent codes, account for literal percents, verify file and URL code multiplicity and check stand-alone multi-argument codes.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a Linux launcher works from a terminal but mishandles the desktop's file or URL arguments.

A launcher declaring both %f and %U yields multiple_file_or_url_codes. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not parse raw Desktop Entry quoting, expand credentials or paths, invoke a shell or launch the application.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Desktop Entry Specification 1.5 Exec](https://specifications.freedesktop.org/desktop-entry/1.5/exec-variables.html)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
