---
name: xdg-mime-default-handler-resolution-testing
description: "Reproduce a saved MIME default from ordered mimeapps lists and independently established installed and associated desktop IDs."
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

# XDG MIME Default Handler Resolution Testing

## Overview

Reproduce a saved MIME default from ordered mimeapps lists and independently established installed and associated desktop IDs. Interpret findings within the stated evidence profile.

## When to Use

- Use when a file opens in the wrong application after a package or user preference update.
- Choose `xdg-desktop-id-precedence-testing` if the selected ID is correct but resolves to the wrong file.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply mime, defaults as ordered arrays from effective mimeapps files, eligible as installed and associated IDs, and observed as the selected ID or null.

### 2. Evaluate the records

Find the first eligible ID in precedence order. Mark implementations' association-only fallback as unverified when no explicit default survives.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a file opens in the wrong application after a package or user preference update.

A missing first launcher falls through to the next eligible launcher in its list. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Capture prior association and removal evaluation independently. The harness does not parse mimeapps.list, start handlers or predict desktop-specific fallback.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [MIME Applications Associations 1.0.1](https://specifications.freedesktop.org/mime-apps/1.0.1/)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
