---
name: http-304-cache-freshening-testing
description: "Verify which eligible stored responses receive a 304 Cache-Control update while retaining their captured body bytes."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [http, cache, revalidation]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c7c3940582eff1288064b16db952ec9e1d709139/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2782. Code and third-party material have separate terms."
---

# HTTP 304 Cache Freshening Testing

## Overview

Check a strongly validated 304 against a before-and-after snapshot of eligible stored 200 responses. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a 304 appears to freshen the wrong language variant or unexpectedly changes the stored payload.
- Use HTTP Vary variant selection evidence to establish which stored responses are eligible, and use rust-reqwest-etag-revalidation for Rust reqwest client-side single-entry JSON deserialization and ETag reuse.

## Prerequisites

Provide saved stored-response records, the 304 strong ETag and Cache-Control value, and the observed post-update records. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Use the supplied eligibility conditions to identify records that could be selected for the request. Keep the IDs and captured SHA-256 of stored bodies stable.

### 2. Perform the task

Match the 304 strong validator against eligible stored records. Compare the new Cache-Control on matched records and the unchanged value on other records.

### 3. Verify the result

Check that every recorded body retains its prior hash. Report header mismatches and body changes individually.

## Examples

An English response and a French response were stored. Only the English response is eligible and matches the revalidation ETag. The illustrative expected result is only the English Cache-Control value changes and both stored body hashes are unchanged. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The verifier handles one strong validator and the Cache-Control field. Weak validators, absent validators and other stored fields are outside this profile.
- The result depends on the correctness of the supplied eligibility and body hashes.
- The eligible strong-validator update follows RFC 9111. Byte-identical recorded bodies are the fixture verification observation.

## Safety and side effects

Use saved metadata only. The harness does not revalidate a real response or modify cache state.

## Sources and related skills

- [RFC 9111 section 4.3.4](https://www.rfc-editor.org/rfc/rfc9111#section-4.3.4)
- [RFC 9111 section 3.2](https://www.rfc-editor.org/rfc/rfc9111#section-3.2)
- [rust-reqwest-etag-revalidation](https://github.com/sickn33/agentic-awesome-skills/blob/0c5847efe095f03285afb8b5d417cffd1861263d/skills/rust-reqwest-etag-revalidation/SKILL.md)
- [web-performance-optimization](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/web-performance-optimization/SKILL.md)
- [http-status-code-tester](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/http-status-code-tester/SKILL.md)
