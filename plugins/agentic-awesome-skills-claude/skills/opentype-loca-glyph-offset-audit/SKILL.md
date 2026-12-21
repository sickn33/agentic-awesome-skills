---
name: opentype-loca-glyph-offset-audit
description: "Check short or long loca offsets against the exported TrueType glyph count and glyf byte span."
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

# OpenType loca Glyph Offset Audit

## Overview

Check short or long loca offsets against the exported TrueType glyph count and glyf byte span. Interpret findings within the stated evidence profile.

## When to Use

- Use when a font with empty or composite glyphs develops a truncated or inconsistent location table.
- Choose `opentype-gvar-axis-coverage-audit` if the affected offsets belong to variable glyph data.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Provide glyph_count from maxp, offset_format from head, glyf_length in bytes and raw offset entries from loca including the final entry.

### 2. Evaluate the records

Scale short entries by two and compare absolute offsets with glyf length. Require one final entry and permit equal adjacent offsets for empty glyphs.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a font with empty or composite glyphs develops a truncated or inconsistent location table.

A short final entry of 7 needs 14 glyf bytes. A 12-byte glyf table yields loca_beyond_glyf. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not parse glyph contours or require a particular padded glyf table length.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, loca](https://learn.microsoft.com/en-us/typography/opentype/spec/loca)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
