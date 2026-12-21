---
name: ocfl-object-root-declaration-audit
description: "Verify the OCFL 1.1 object root marker name and NAMASTE bytes before selecting inventory rules."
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

# OCFL Object Root Declaration Audit

## Overview

Verify the OCFL 1.1 object root marker name and NAMASTE bytes before selecting inventory rules. Interpret findings within the stated evidence profile.

## When to Use

- Use when an object directory is mistaken for a storage root or its declaration no longer matches the expected version.
- Choose `ocfl-inventory-sidecar-fixity-verification` if the root marker is valid and you need to check inventory bytes.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply marker_files with name and bytes_hex for every captured OCFL object marker in the selected directory. Use controlled raw bytes and preserve the required final LF.

### 2. Evaluate the records

Compare marker count, the 1.1 filename and the declared version text. Report a known different version as outside the captured profile.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an object directory is mistaken for a storage root or its declaration no longer matches the expected version.

A marker named for 1.1 containing the line for 1.0 yields ocfl_declaration_contents_disagree. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Checks the object declaration only. Storage root declarations, full directory structure, object version upgrades and extension payloads are outside scope.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OCFL 1.1 §3.2](https://ocfl.io/1.1/spec/)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
