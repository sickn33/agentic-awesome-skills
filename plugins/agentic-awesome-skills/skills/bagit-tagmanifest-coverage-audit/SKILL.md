---
name: bagit-tagmanifest-coverage-audit
description: "Check that a BagIt tag manifest covers each payload manifest and avoids forbidden payload or tag-manifest targets."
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

# BagIt Tag Manifest Coverage Audit

## Overview

Check that a BagIt tag manifest covers each payload manifest and avoids forbidden payload or tag-manifest targets. Interpret findings within the stated evidence profile.

## When to Use

- Use when a transfer validates payload paths yet fails to include the payload manifests in tag fixity coverage.
- Choose `bagit-payload-manifest-coverage-audit` if you are comparing files under data/ with the payload manifest.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply payload_manifests as observed filenames and entries from one parsed tag manifest. Use paths relative to the bag directory.

### 2. Evaluate the records

Compare coverage of all payload manifests. Report references into data/ and top-level tag manifests as forbidden.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a transfer validates payload paths yet fails to include the payload manifests in tag fixity coverage.

A tag manifest that skips manifest-sha256.txt and references itself yields two distinct findings. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- The verifier inspects a selected normalized tag inventory. It does not verify file presence, check checksums or require every optional tag file.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [RFC 8493 §2.2.1](https://www.rfc-editor.org/rfc/rfc8493)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
