---
name: bagit-payload-oxum-audit
description: "Recompute the payload's octet and stream counts and compare them with the supplied BagIt Payload-Oxum value."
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

# BagIt Payload-Oxum Audit

## Overview

Recompute the payload's octet and stream counts and compare them with the supplied BagIt Payload-Oxum value. Interpret findings within the stated evidence profile.

## When to Use

- Use when an ingest job needs a quick completeness check before a separate fixity pass.
- Choose `bagit-payload-fixity-verification` if counts match but a file may have changed without changing size.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply oxum as the exact field value and sizes as the complete authorized regular payload file sizes in bytes, including zero-length files.

### 2. Evaluate the records

Compare total octets and the file count. Keep the result as a completeness hint and run independent byte-level checks before declaring the bag valid.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an ingest job needs a quick completeness check before a separate fixity pass.

File sizes 3, 0 and 7 have Payload-Oxum 10.3. A declared 10.2 yields payload_oxum_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Equal size and count leave byte identity unverified. This profile requires exact complete size evidence and bounds file counts.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [RFC 8493 §2.2.2](https://www.rfc-editor.org/rfc/rfc8493)
- [git-submodule-release-archive-coverage](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-submodule-release-archive-coverage/SKILL.md)
- [git-lfs-pointer-payload-audit](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/git-lfs-pointer-payload-audit/SKILL.md)
