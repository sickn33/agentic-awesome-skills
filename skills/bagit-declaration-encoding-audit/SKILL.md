---
name: bagit-declaration-encoding-audit
description: "Check the two-line BagIt 1.0 declaration against a defined ASCII-compatible UTF-8 tag-file profile."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [preservation, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# BagIt Declaration Encoding Audit

## Overview

Check the two-line BagIt 1.0 declaration against a defined ASCII-compatible UTF-8 tag-file profile. Interpret findings within the stated evidence profile.

## When to Use

- Use when an ingest pipeline rejects bagit.txt after an editor rewrites its version, encoding marker or byte order mark.
- Choose `bagit-payload-manifest-coverage-audit` if the declaration parses but a payload path is missing.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply exact bagit_txt_hex from a bounded single declaration file selected by the user. Preserve its order, line endings and any BOM.

### 2. Evaluate the records

Decode only the supported declaration profile. Check the two expected fields and accept LF or CRLF for the capture.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an ingest pipeline rejects bagit.txt after an editor rewrites its version, encoding marker or byte order mark.

A UTF-8 BOM yields declaration_bom. A declaration advertising 0.97 yields bagit_declaration_version_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- This is the BagIt 1.0 UTF-8 tag profile. Other character encodings and bag versions require separate handling.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [RFC 8493 §2.1.1](https://www.rfc-editor.org/rfc/rfc8493)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
