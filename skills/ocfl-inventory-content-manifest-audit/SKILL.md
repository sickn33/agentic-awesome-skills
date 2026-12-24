---
name: ocfl-inventory-content-manifest-audit
description: "Resolve a selected OCFL version state by digest and detect contradictory logical or manifest path assignments."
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

# OCFL Inventory Content Manifest Audit

## Overview

Resolve a selected OCFL version state by digest and detect contradictory logical or manifest path assignments. Interpret findings within the stated evidence profile.

## When to Use

- Use when a version snapshot points to a digest that is absent from the object manifest or is not reconstructible as files.
- Choose `ocfl-inventory-version-lineage-audit` if the discrepancy concerns version order or the head pointer.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply manifest and one version state as lower-case SHA-512 keys mapped to path arrays, plus content_directory. Use portable logical and physical paths from a reviewed snapshot.

### 2. Evaluate the records

Check each state digest against the manifest. Validate the selected content path shape and identify duplicate paths or file-versus-directory conflicts.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a version snapshot points to a digest that is absent from the object manifest or is not reconstructible as files.

A state referencing a digest outside the manifest yields state_digest_absent_from_manifest. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not access object files, verify presence or hash bytes. The chosen lower-case SHA-512 profile does not validate every permissible OCFL path or digest scheme.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OCFL 1.1 §3.5](https://ocfl.io/1.1/spec/)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
