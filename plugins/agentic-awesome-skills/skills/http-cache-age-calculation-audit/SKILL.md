---
name: http-cache-age-calculation-audit
description: "Recompute a cache's current age from bounded Date, Age, transit, and residency evidence for the RFC 9111 conservative profile."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [http, cache, timing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c7c3940582eff1288064b16db952ec9e1d709139/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2782. Code and third-party material have separate terms."
---

# HTTP Cache Age Calculation Audit

## Overview

Validate an explicit conservative age calculation against a fixed timing capture. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a cache appears to undercount response transmission delay, Age, or time spent resident.
- Check variant reuse and 304 updates separately when it is unclear which stored response was used.

## Prerequisites

Use a fixed-clock capture with request time, response time, received Date and Age, and the observation time. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the times within one measured clock domain and normalize to integral seconds before the audit.

### 2. Perform the task

Compute nonnegative apparent age, response delay and corrected age value. Apply the conservative maximum to obtain the initial age, then add resident time.

### 3. Verify the result

Report the discrepancy and its timing terms. Investigate inconsistent timestamps at the capture boundary.

## Examples

Request 100, response 102, Date 101, Age 4, and observation 112. The illustrative expected result is a current age of 16 seconds in the selected conservative profile. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- This profile uses integer seconds and does not model overflow saturation or clock error bounds.
- The chosen formula does not establish cache freshness lifetime or TTL policy.
- RFC 9111 describes the arithmetic. This audit selects its conservative max-of-two initial age option as project policy.

## Safety and side effects

Read timing evidence offline. It does not fetch the origin or invalidate a cache.

## Sources and related skills

- [RFC 9111 section 4.2.3](https://www.rfc-editor.org/rfc/rfc9111#section-4.2.3)
- [web-performance-optimization](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/web-performance-optimization/SKILL.md)
- [http-status-code-tester](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/http-status-code-tester/SKILL.md)
