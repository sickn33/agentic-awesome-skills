---
name: cmake-install-relocatability-testing
description: "Verify that a fresh CMake consumer resolves an installed target under a moved prefix, builds independently and produces the expected output."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [cmake, packaging, native]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# CMake Install Relocatability Testing

## Overview

Test the consumer-facing package after relocating its install tree. Catch imported include or library paths stranded under the original prefix. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when an installed CMake export works on the build machine and fails after unpacking or moving the package.
- Review pkg-config static closure separately if the same release ships a .pc file.

## Prerequisites

Supply a trusted installed package, a separate minimal consumer and their saved evidence. The verified fixture uses CMake 3.31.6 and GCC 14.2.0 on Linux. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

In approved scratch, install the trusted fixture to a temporary prefix and move it to a new prefix. Establish the original prefix and package build tree are unavailable to the consumer.

### 2. Perform the task

Configure a fresh consumer with the moved prefix and a constrained find_package search. Capture resolved imported locations and include paths. Build and run only the reviewed fixture, collecting the exit codes and exact expected integer output.

### 3. Verify the result

Pass the captured evidence into the harness. Use the target property and stage names to distinguish leaked paths from consumer or oracle failures.

## Examples

The imported include directory points one component outside the relocated prefix despite the expected consumer output. The illustrative expected result is `path_outside_moved_prefix` for the imported include path. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The fixture assumes the audited target's captured library and include paths should be below the installed prefix. Independently discovered system dependencies require a different policy.
- The profile uses normalized POSIX or drive-letter Win32 path components. Symlink resolution, generator expressions, multi-config property selection and other toolchains require independent captured evidence.
- CMake 3.31 package helper and import documentation defines the installation mechanism. Prefix containment and the expected runtime value are fixture policy.

## Safety and side effects

The audit reads saved metadata only. CMake package configuration can execute code, so an actual configure, build or run requires explicit approval and a trusted package and fixture.

## Sources and related skills

- [CMake 3.31 CMakePackageConfigHelpers](https://cmake.org/cmake/help/v3.31/module/CMakePackageConfigHelpers.html)
- [CMake 3.31 importing and exporting guide](https://cmake.org/cmake/help/v3.31/guide/importing-exporting/index.html)
- [cpp-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cpp-pro/SKILL.md)
- [c-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/c-pro/SKILL.md)
