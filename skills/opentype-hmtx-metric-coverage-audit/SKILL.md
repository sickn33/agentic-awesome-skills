---
name: opentype-hmtx-metric-coverage-audit
description: "Verify actual horizontal metric encoding and reused advance widths against selected glyph expectations."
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

# OpenType hmtx Metric Coverage Audit

## Overview

Verify actual horizontal metric encoding and reused advance widths against selected glyph expectations. Interpret findings within the stated evidence profile.

## When to Use

- Use when a compact hmtx export changes a glyph's spacing despite preserving the number of glyphs.
- Choose `opentype-composite-glyph-reference-audit` if the problem involves component nesting or cycles.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply glyph_count, hmetrics from hhea, the unpadded table_hex and expected entries containing glyph, advance and bearing.

### 2. Evaluate the records

Compute lengths of long records and trailing bearings. Resolve each expected glyph's advance, repeating the final explicit advance for trailing records.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a compact hmtx export changes a glyph's spacing despite preserving the number of glyphs.

A third glyph with only a trailing bearing uses the second explicit advance. Expecting the first yields hmtx_metric_value_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- This reads static hmtx metrics from a captured table, without applying HVAR, shaping or platform hinting.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, hmtx](https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
