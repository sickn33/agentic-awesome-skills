---
name: opentype-sfnt-table-directory-audit
description: "Verify table span ordering, alignment and plausible bounds from one exported single-font SFNT directory."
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

# OpenType SFNT Table Directory Audit

## Overview

Verify table span ordering, alignment and plausible bounds from one exported single-font SFNT directory. Interpret findings within the stated evidence profile.

## When to Use

- Use when an exported TTF or OTF appears to have overlapping or out-of-file table offsets.
- Choose `opentype-sfnt-table-checksum-audit` if the table span is known and you need to verify its contents.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply file_length and tables in original directory order. Each entry has four-byte ASCII tag, offset and length. Supply only the records of one flat font.

### 2. Evaluate the records

Compute where the directory ends. Compare each table span and four-byte alignment, track tag order and check overlaps under the single-font fixture policy.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an exported TTF or OTF appears to have overlapping or out-of-file table offsets.

Two nonempty spans overlapping at 52 yield table_ranges_overlap. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not parse raw directory headers, check table values or interpret TTC sharing, WOFF, WOFF2 or padding bytes.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, otff](https://learn.microsoft.com/en-us/typography/opentype/spec/otff)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
