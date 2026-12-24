---
name: http-precondition-order-testing
description: "Check RFC 9110 precondition order for controlled GET, HEAD, and PATCH cases, including stale writes and competing validators."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [http, testing, preconditions]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c7c3940582eff1288064b16db952ec9e1d709139/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2782. Code and third-party material have separate terms."
---

# HTTP Precondition Order Testing

## Overview

Compare an observed handler result against the selected HTTP precondition sequence and an explicit mutation policy. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a trusted handler returns an unexpected 304 or 412, or a stale version can change the fixture.
- Use HTTP range response testing for If-Range and byte-range selection.

## Prerequisites

Use a capture from an authorized existing-resource fixture. Provide parsed preconditions, the current ETag and the last-modified time. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Establish that the handler would otherwise accept the operation. Record parsed field values and exact method. Leave invalid-date policy and nonexistent resources outside this profile.

### 2. Perform the task

Evaluate If-Match first. Evaluate If-Unmodified-Since only when If-Match is absent. Then consider If-None-Match. Apply If-Modified-Since only to GET or HEAD when If-None-Match is absent.

### 3. Verify the result

Check the response status and a separate mutation counter. A rejected request must leave the fixture unchanged under the declared test policy.

## Examples

A PATCH supplies both a matching strong ETag and an older If-Unmodified-Since value. The illustrative expected result is the fixture response 204 and one mutation because If-Match takes precedence. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The profile assumes an existing resource with a valid Last-Modified value and a normally successful GET, HEAD or PATCH. It omits already-applied duplicate success and range processing.
- An observed status and counter describe the supplied test. They do not prove production atomicity.
- RFC 9110 establishes the sequence and applicable 304 or 412 outcomes. The success statuses and counters are explicit fixture policy.

## Safety and side effects

Evaluate saved fixture observations. Real requests, writes, caches and service credentials are outside the harness.

## Sources and related skills

- [RFC 9110 section 13.2.2](https://www.rfc-editor.org/rfc/rfc9110#section-13.2.2)
- [http-range-response-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/http-range-response-testing/SKILL.md)
- [rust-reqwest-etag-revalidation](https://github.com/sickn33/agentic-awesome-skills/blob/0c5847efe095f03285afb8b5d417cffd1861263d/skills/rust-reqwest-etag-revalidation/SKILL.md)
- [api-contract-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/api-contract-testing/SKILL.md)
