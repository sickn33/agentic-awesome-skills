---
name: elf-runpath-dependency-resolution-testing
description: "Check saved ELF DT_NEEDED and DT_RUNPATH evidence for a glibc fixture whose direct shared dependency cannot locate its own helper."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [elf, glibc, native]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# ELF RUNPATH Dependency Resolution Testing

## Overview

Locate which referring object lacks a candidate in its own RUNPATH after link succeeds and runtime loading fails. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when an executable's RUNPATH finds its direct library but the Linux loader reports a missing library required by that dependency.
- Use separate build-time discovery and link checks to confirm the intended install set.

## Prerequisites

Supply saved ELF dynamic tag metadata for a closed Linux glibc fixture. The observed profile uses glibc 2.41 and GNU readelf 2.44. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the executable and explicitly selected library inventory. For trusted fixture outputs, readelf -d can capture direct DT_NEEDED and DT_RUNPATH entries. Project only fixture libraries and supported ORIGIN entries.

### 2. Perform the task

For each referring object, look up its direct fixture dependencies in that object's own declared RUNPATH. Track visited objects and report missing candidates at the referring library.

### 3. Verify the result

Compare the report with raw capture and, for a separately authorized trusted fixture, the loader outcome. Leave environment paths, loader caches and system resolution outside the audit.

## Examples

An executable has ORIGIN/lib, but its direct library has no RUNPATH and needs a helper in that same directory. The illustrative expected result is `no_candidate_in_own_runpath` on the direct library for the helper. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- Scope is a closed glibc fixture with unique basenames and supported ORIGIN segments, without RPATH, loader environment overrides, conflicting loaded names, platform tokens or system search.
- The model assesses fixture-local candidates. It does not validate ELF binaries, architecture, SONAME identity, symbol versioning or actual loading of a supplied binary.
- ELF defines the dynamic tags and glibc documents the direct-only RUNPATH lookup. Checking the recorded fixture inventory is a compatibility comparison.

## Safety and side effects

Use saved dynamic tags by default. Treat every string as data. The verifier does not execute binaries, ldd or the loader and does not search host directories.

## Sources and related skills

- [System V ELF dynamic linking](https://gabi.xinuos.com/elf/08-dynamic.html)
- [glibc 2.41 loader implementation](https://sourceware.org/git/?p=glibc.git;a=blob;f=elf/dl-load.c;hb=glibc-2.41)
- [Linux ld.so RUNPATH search order](https://man7.org/linux/man-pages/man8/ld.so.8.html)
- [cpp-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cpp-pro/SKILL.md)
- [c-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/c-pro/SKILL.md)
