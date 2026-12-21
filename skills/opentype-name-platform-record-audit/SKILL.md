---
name: opentype-name-platform-record-audit
description: "Verify exported UTF-16BE name records for a declared Windows language and naming contract."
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

# OpenType Windows Name Record Audit

## Overview

Verify exported UTF-16BE name records for a declared Windows language and naming contract. Interpret findings within the stated evidence profile.

## When to Use

- Use when the shipped font name differs by locale or a record contains malformed UTF-16BE.
- Choose `opentype-stat-axis-label-coverage` if the strings decode but an axis label points to an absent name ID.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply records with platform, encoding, language, id and utf16be hex, filtered to platform 3 and encodings 1 or 10. Supply expected records with encoding, language, id and text.

### 2. Evaluate the records

Check record ordering. Decode the supplied strings strictly. Match the expected platform, encoding, language and name ID without guessing a locale fallback.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because the shipped font name differs by locale or a record contains malformed UTF-16BE.

Moving an English family name to the Japanese language ID yields platform_name_snapshot_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Only the selected platform and strings are checked. macOS naming, language-tag mapping, family grouping and typography are separate.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OpenType 1.9.1, name](https://learn.microsoft.com/en-us/typography/opentype/spec/name)
- [design-how-make-font](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/design-how-make-font/SKILL.md)
- [better-typography](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/better-typography/SKILL.md)
