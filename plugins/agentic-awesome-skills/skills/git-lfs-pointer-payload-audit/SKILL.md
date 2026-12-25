---
name: git-lfs-pointer-payload-audit
description: "Check the declared size and SHA-256 of a Git LFS v1 pointer against an explicitly supplied local payload without fetching it."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [git-lfs, integrity, release]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/879c4f2a7fa1fedccafe15409668235f516fc361/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2707. Code and third-party material have separate terms."
---

# Git LFS Pointer Payload Audit

## Overview

Verify a small Git LFS pointer against local candidate bytes. Distinguish an invalid pointer, an unavailable payload, a size mismatch, and a same-size digest mismatch. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a Git LFS file in a release artifact or cache may be a pointer, missing, or corrupt.
- Verify pinned submodule members separately when a Git tree entry points to another commit.

## Prerequisites

Supply an approved local canonical v1 pointer and optionally one approved local payload. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Read the bounded pointer first. Check the selected version line, lowercase SHA-256 OID and declared size before opening any payload.

### 2. Perform the task

Compare sizes. When equal, hash the file in fixed-size chunks, stopping if it grows beyond the declared size.

### 3. Verify the result

Report scope and exact mismatch. If no payload was supplied or the file is absent, report the comparison as unverified.

## Examples

A four-byte LFS payload changes from `fake` to `bake`. The illustrative expected result is `payload_oid_mismatch` even though the byte counts match. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit pointer.txt payload.bin`.

## Limitations

- The first profile accepts the canonical three-line LF representation and SHA-256. Extension fields, legacy version URLs and larger objects need separate handling.
- A match establishes consistency with the supplied pointer. Publisher identity and repository signature verification require separate evidence.
- Size and OID come from the LFS pointer format. The accepted size cap and narrow three-line profile are harness policy.

## Safety and side effects

Read approved stable local regular files only. Do not fetch, hydrate, invoke smudge filters, follow a symlink payload, or change tracked files.

## Sources and related skills

- [Git LFS v3.6.1 pointer format](https://github.com/git-lfs/git-lfs/blob/v3.6.1/docs/spec.md)
- [mlops-engineer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mlops-engineer/SKILL.md)
- [unity-developer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/unity-developer/SKILL.md)
