---
name: opentype-fvar-axis-instance-validation
description: "Check variable font axis ranges and named-instance coordinates before shipping an editable font."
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

# OpenType fvar Axis and Instance Validation

## Overview

Check variable font axis ranges and named-instance coordinates before shipping an editable font. Interpret findings within the stated evidence profile.

## When to Use

- Use when a named instance jumps to an unexpected setting after an exporter changes the available design axes.
- Choose `opentype-avar-segment-map-validation` if the axis range is valid but normalized positions map incorrectly.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply axes in fvar order, each with tag, min, default and max. Supply instances as ordered coordinate arrays. Encode positions as signed raw 16.16 integers, with one user unit equal to 65536.

### 2. Evaluate the records

Check declared range and axis uniqueness, then compare each instance coordinate to that ordered axis range.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a named instance jumps to an unexpected setting after an exporter changes the available design axes.

A weight coordinate of 950 on an axis whose upper bound is 900 yields named_coordinate_outside_axis. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not instantiate outlines, resolve instance names or check variation data, localized style names or compatibility with CSS weights.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, fvar](https://learn.microsoft.com/en-us/typography/opentype/spec/fvar)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
