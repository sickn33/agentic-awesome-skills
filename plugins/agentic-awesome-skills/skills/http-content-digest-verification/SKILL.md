---
name: http-content-digest-verification
description: "Check Content-Digest and Repr-Digest independently against the correct saved HTTP byte sequences, including partial responses."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [http, integrity, digest]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c7c3940582eff1288064b16db952ec9e1d709139/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2782. Code and third-party material have separate terms."
---

# HTTP Content Digest Verification

## Overview

Recompute a scoped digest field for each supplied byte sequence and report missing representation evidence. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a whole-representation digest seems to disagree with a partial or content-coded message.
- Use HTTP range response testing to verify status, selection and bounds before evaluating byte identity.

## Prerequisites

Supply an authorized saved message body after transfer decoding, still retaining applicable content coding, and optionally the full selected representation bytes. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Label message content and representation bytes independently before hashing. Record automatic transport or client transformations at capture.

### 2. Perform the task

Parse the selected single-entry digest profile and compare the computed digest for the corresponding byte sequence. Leave a missing representation explicitly unverified.

### 3. Verify the result

Report fields independently. Distinguish byte consistency from authenticity and from trust in the producer's capture.

## Examples

A saved 206 carries three content bytes and identifies the digest of the full ten-byte representation. The illustrative expected result is each digest is compared with its own byte sequence. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The supported structured-field subset is one bare sha-256 or sha-512 member without dictionary parameters. Combined or unsupported fields need an appropriate full parser.
- Verification does not authenticate a sender or reconstruct a representation from missing bytes.
- RFC 9530 defines the byte scopes. Canonical Base64 and single-member support are the declared harness profile.

## Safety and side effects

Keep saved bytes local. The harness neither fetches content nor runs an archive or content decoder.

## Sources and related skills

- [RFC 9530 Content-Digest and Repr-Digest](https://www.rfc-editor.org/rfc/rfc9530)
- [RFC 8941 byte sequences](https://www.rfc-editor.org/rfc/rfc8941#section-3.3.5)
- [http-range-response-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/http-range-response-testing/SKILL.md)
- [api-contract-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/api-contract-testing/SKILL.md)
