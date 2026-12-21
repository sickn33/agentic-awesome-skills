---
name: flatpak-sandbox-permission-delta-review
description: "Compare redacted effective Flatpak permission snapshots and surface new grants for review before a desktop release."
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

# Flatpak Sandbox Permission Delta Review

## Overview

Compare redacted effective Flatpak permission snapshots and surface new grants for review before a desktop release. Interpret findings within the stated evidence profile.

## When to Use

- Use when a new build appears to widen file, socket, device, network or D-Bus access.
- Choose `flatpak-exported-desktop-artifact-audit` if the regression concerns exported launchers or metadata filenames.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply before and after arrays of effective grant records with kind, capability and mode from a reviewed capture. Use canonical labels and redact personal paths.

### 2. Evaluate the records

Compare exact new records against the independent baseline. Flag every newly observed scope or access mode for project review.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a new build appears to widen file, socket, device, network or D-Bus access.

Changing a documents grant from read to write yields new_effective_permission_requires_review. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not parse raw finish-args, reason about wildcard containment, introspect portals or apply overrides. A changed record is a review finding.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Flatpak sandbox permissions](https://docs.flatpak.org/en/latest/sandbox-permissions.html)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
