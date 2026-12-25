---
name: bagit-payload-manifest-coverage-audit
description: "Compare each parsed BagIt payload manifest with a bounded inventory of the payload files actually staged."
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

# BagIt Payload Manifest Coverage Audit

## Overview

Compare each parsed BagIt payload manifest with a bounded inventory of the payload files actually staged. Interpret findings within the stated evidence profile.

## When to Use

- Use when a transfer omits a payload member or lists it multiple times after repackaging.
- Choose `bagit-tagmanifest-coverage-audit` if a tag manifest is missing a payload manifest.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply payload_partitions as the complete regular-file path list under data/ and manifests with algorithm and ordered paths. Use the supported portable path subset.

### 2. Evaluate the records

Compare every manifest independently with the same supplied inventory. Detect duplicate manifest algorithms, repeated paths and missing or extra entries.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a transfer omits a payload member or lists it multiple times after repackaging.

Staging data/a and data/b with only data/a in a manifest yields payload_manifest_inventory_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not verify listed hashes, parse percent-encoded paths, scan directories or follow links. Supply one authorized coherent snapshot.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [RFC 8493 §2.1.3 and §3](https://www.rfc-editor.org/rfc/rfc8493)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
