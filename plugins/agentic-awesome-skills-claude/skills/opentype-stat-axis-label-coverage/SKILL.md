---
name: opentype-stat-axis-label-coverage
description: "Check STAT design-axis coverage and look up the name IDs referenced by captured AxisValue records."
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

# OpenType STAT Axis Label Coverage

## Overview

Check STAT design-axis coverage and look up the name IDs referenced by captured AxisValue records. Interpret findings within the stated evidence profile.

## When to Use

- Use when a font style picker shows an incomplete axis label after a variable-font export.
- Choose `opentype-name-platform-record-audit` if a referenced name exists but the Windows string decodes incorrectly.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply fvar_axes, stat_axes in STAT index order, name_ids present in the selected name table, and values containing axis_indices and name_id.

### 2. Evaluate the records

Check each fvar tag is described by STAT. Resolve each supported AxisValue reference by STAT index and the available name IDs.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a font style picker shows an incomplete axis label after a variable-font export.

A valid STAT axis index pointing to an absent name ID yields stat_axis_value_name_missing. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Reads captured reference identities. It does not reconstruct full axis values, format 2 ranges, fallback name synthesis or platform label rendering.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, stat](https://learn.microsoft.com/en-us/typography/opentype/spec/stat)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
