---
name: opentype-sfnt-table-checksum-audit
description: "Recompute one stored OpenType table checksum from its exact captured bytes and the selected directory record."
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

# OpenType SFNT Table Checksum Audit

## Overview

Recompute one stored OpenType table checksum from its exact captured bytes and the selected directory record. Interpret findings within the stated evidence profile.

## When to Use

- Use when a table survives rewriting while the font's original checksum record may still be present.
- Choose `opentype-sfnt-table-directory-audit` if you first need to establish a reliable table span.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply tag, table_hex sliced to the unpadded table extent and directory_checksum as an unsigned 32-bit integer. Evidence is at most 16 KiB for the table.

### 2. Evaluate the records

Pad the byte count to a word boundary for calculation. Zero checksumAdjustment only for head when computing its table checksum. Sum big-endian words modulo 2^32.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a table survives rewriting while the font's original checksum record may still be present.

Changing the last byte of an otherwise identical name table yields table_checksum_mismatch. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- This audits a table directory checksum. Full-font checksumAdjustment, signatures and parsing individual table semantics need independent checks.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, otff](https://learn.microsoft.com/en-us/typography/opentype/spec/otff)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
