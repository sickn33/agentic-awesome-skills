---
name: opentype-composite-glyph-reference-audit
description: "Verify exported composite glyph references are acyclic and compare measured nesting depth with maxp."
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

# OpenType Composite Glyph Reference Audit

## Overview

Verify exported composite glyph references are acyclic and compare measured nesting depth with maxp. Interpret findings within the stated evidence profile.

## When to Use

- Use when a composite render yields missing contours or a tool hits nested component limits after subsetting.
- Choose `opentype-loca-glyph-offset-audit` if the problem is locating glyph bytes in the glyf table.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply components as a glyph-indexed array of component index arrays and declared_depth from maxp. Empty arrays represent non-composite glyphs in the captured subset.

### 2. Evaluate the records

Resolve each reference and compute depths iteratively from leaf glyphs. Compare the maximum with the declared value when the capture covers the full font.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a composite render yields missing contours or a tool hits nested component limits after subsetting.

A composite referencing a glyph that indirectly references itself yields composite_reference_cycle. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Component transformations, outlines and rendering are outside scope. Depth comparison needs a complete local graph from the same artifact.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, glyf](https://learn.microsoft.com/en-us/typography/opentype/spec/glyf)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
