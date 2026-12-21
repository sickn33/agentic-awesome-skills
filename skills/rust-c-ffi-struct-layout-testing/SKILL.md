---
name: rust-c-ffi-struct-layout-testing
description: "Compare independently measured C and repr(C) Rust struct size, alignment and named member offsets for one exact target."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [rust, ffi, abi]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust and C FFI Struct Layout Testing

## Overview

Check a public C record against its Rust declaration using size, alignment and member-offset measurements from both compilers. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when changing a C header or Rust repr(C) declaration that crosses a language boundary.
- Retain library discovery and linking checks independently of representational layout.

## Prerequisites

Supply matching target and compiler evidence for one standard-layout C struct and its Rust repr(C) counterpart. The documented probe profile uses C11 and Rust 1.85.0 with offset_of!. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the exact target ABI and compiler versions. For trusted local probes use C sizeof, _Alignof and offsetof. Independently use Rust size_of, align_of and offset_of! for the intended repr(C) declaration.

### 2. Perform the task

Capture the required fields using the same names on both sides. Compare size and alignment, then compare each field's byte offset.

### 3. Verify the result

Report the mismatched measure or missing field evidence. Repeat separately for each supported build target and packing configuration.

## Examples

Both binaries report eight bytes and alignment four, but the Rust declaration swaps two C members. The illustrative expected result is two member offset findings despite matching size and alignment. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- This compares captured layout evidence for a nonempty struct with named byte-addressable fields. Bit-fields, packing, flexible arrays, representation of nested members and enums need their own probes.
- Layout equality alone leaves ownership, aliasing, function calling conventions and valid value domains unverified.
- C11 and the pinned Rust Reference define the layout mechanisms. The chosen target and field set form the comparison contract.

## Safety and side effects

The harness reads numeric evidence only. Compile and run probes separately only for reviewed generated or authorized code.

## Sources and related skills

- [ISO WG14 N1570 C11 committee draft, structure layout and offsetof](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf)
- [Rust 1.85.0 C representation](https://doc.rust-lang.org/1.85.0/reference/type-layout.html#the-c-representation)
- [Rust 1.85.0 core::mem::offset_of](https://doc.rust-lang.org/1.85.0/core/mem/macro.offset_of.html)
- [rust-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/rust-pro/SKILL.md)
- [c-pro](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/c-pro/SKILL.md)
