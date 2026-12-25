---
name: pkg-config-static-link-closure-testing
description: "Check emitted public and static library flags and verify a separate consumer links against a package's declared private dependency closure."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [pkg-config, static-linking, native]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# pkg-config Static Link Closure Testing

## Overview

Reproduce a downstream unresolved symbol caused by a missing private link dependency in installed pkg-config metadata. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when ordinary pkg-config output looks correct but a consumer linking the package's static archive reports an undefined symbol.
- Check moved-prefix CMake exports independently if the package distributes both interfaces.

## Prerequisites

Supply ordered library flags from isolated pkg-config calls, the independently declared expected flags and the recorded result of an approved static fixture link and consumer run. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Use a trusted staged .pc inventory and pinned pkgconf. Bind its search to the fixture package directory. Save library tokens from both pkg-config --libs and pkg-config --static --libs while retaining the original output for review.

### 2. Perform the task

Lead with the test source or object and use only approved flags with the trusted compiler. Record the link status and exact fixture output for a successful run. Treat --static as a metadata-query mode and choose static archives explicitly or via the trusted fixture's closed library directory.

### 3. Verify the result

Compare ordered flags and stage results with independent requirements. Identify whether metadata, link or runtime evidence failed.

## Examples

The static flag output omits -lhelper although the package's static API function references its symbol. The illustrative expected result is a static flag difference and a failing downstream link. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The parser compares ordered -l name tokens from a normalized capture. Opaque flags, link groups, toolchain defaults, sysroot discovery and .pc grammar are outside scope.
- A matching ledger proves only the supplied fixture contract and observed result. Other architectures and archive variants need their own evidence.
- pkgconf describes static queries and private flags. Exact token order and the test value come from the declared fixture.

## Safety and side effects

The audit executes no pkg-config, shell or compiler. Generated or third-party flags require separate authorization and review before any native run.

## Sources and related skills

- [pkgconf 1.8.1 package file documentation](https://github.com/pkgconf/pkgconf/blob/pkgconf-1.8.1/man/pc.5)
- [pkgconf 1.8.1 command manual](https://github.com/pkgconf/pkgconf/blob/pkgconf-1.8.1/man/pkgconf.1)
- [cpp-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cpp-pro/SKILL.md)
- [c-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/c-pro/SKILL.md)
