---
name: opentype-avar-segment-map-validation
description: "Verify OpenType avar 1.0 axis count, normalization anchors and non-retrograde mapping order."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [opentype, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# OpenType avar Segment Map Validation

## Overview

Verify OpenType avar 1.0 axis count, normalization anchors and non-retrograde mapping order. Interpret findings within the stated evidence profile.

## When to Use

- Use when a variable font axis changes direction or fails to apply nonlinear normalization after export.
- Choose `opentype-fvar-axis-instance-validation` if the design-space bounds or named coordinates may be wrong.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply fvar_axes and maps in the same order. Each mapping is a pair of raw normalized F2DOT14 values. Use an empty array for an axis with no remapping records.

### 2. Evaluate the records

Check one map per axis. Nonempty maps need the three identity anchors, strictly increasing source values and nondecreasing destination values.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a variable font axis changes direction or fails to apply nonlinear normalization after export.

A remapped axis without 0 to 0 yields avar_missing_identity_anchor. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Covers avar 1.0 table projections. It does not evaluate actual interpolation, renderer behavior or variation transforms from other versions.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, avar](https://learn.microsoft.com/en-us/typography/opentype/spec/avar)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
