---
name: ocfl-inventory-version-lineage-audit
description: "Compare OCFL 1.1 inventory version keys, actual directory names and head while preserving padding semantics."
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

# OCFL Inventory Version Lineage Audit

## Overview

Compare OCFL 1.1 inventory version keys, actual directory names and head while preserving padding semantics. Interpret findings within the stated evidence profile.

## When to Use

- Use when an OCFL object copy appears to contain a version hole, a different head or renamed version folders.
- Choose `ocfl-object-root-declaration-audit` if the object version marker itself is uncertain.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply inventory_versions, directories for the selected object's version directories and head as captured names. Exclude unrelated extension directories.

### 2. Evaluate the records

Sort by version number, enforce the initialization naming convention and continuity, then check head and physical directory agreement.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an OCFL object copy appears to contain a version hole, a different head or renamed version folders.

A padded history with v01 and v03 but no v02 yields invalid_version_lineage. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- It checks version names and selected directory presence. Inventory state content, sidecars and migrations remain separate.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OCFL 1.1 §3.3 and §3.5](https://ocfl.io/1.1/spec/)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
