---
name: ime-composition-form-testing
description: "Replay scoped browser composition and Enter events to catch early submission, duplicate submission, or loss of committed text."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [ime, forms, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ff2314c136b7035a1d0988e0bf31a3a8440be0b8/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2834. Code and third-party material have separate terms."
---

# IME Composition Form Testing

## Overview

Verify a form's product-defined Enter behavior across a captured composition timeline. Check the submitted value as well as the submission count. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when Enter selects an IME candidate and also triggers a form submit, or a handler drops committed text.
- Use a grapheme-limit test when the committed text is correct but the form and server disagree on length.

## Prerequisites

Supply bounded synthetic or authorized observed events and an explicit submission transcript. Use Node 24.22.3 for the reference replay. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Capture compositionstart, input, compositionend and keydown with their existing order. Preserve isComposing, repeat and the final value.

### 2. Perform the task

Exercise the declared form policy and compare submissions by event index. While composition is active or the key reports isComposing, Enter does not submit. The explicit repeat policy ignores repeated keydowns.

### 3. Verify the result

Assert one submission after the deliberate post-composition Enter and compare the exact text. Record actual native ordering and platform evidence separately.

## Examples

Composition selects 日本. Enter inside composition is followed by a later deliberate Enter. The illustrative expected result is the later event submits the complete string once. Run `node verify.mjs --self-test` on the extracted reference. Audit the selected fixture or evidence with `node verify.mjs --audit evidence.json`.

## Limitations

- The harness replays synthetic records. It does not prove native OS IME ordering, browser default actions, or assistive-technology behavior.
- The form policy assumes compositionend carries the committed field value. Adapt capture if a browser or framework provides it in a separate input event.
- UI Events defines the modeled event properties. The actual submission and repeat behavior are the application's policy.

## Safety and side effects

Replay local data without a browser connection. Keep user-entered private strings out of shared evidence.

## Sources and related skills

- [UI Events working draft 21 February 2026](https://www.w3.org/TR/2026/WD-uievents-20260221/)
- [Input Events Level 2 working draft 20 November 2026](https://www.w3.org/TR/2026/WD-input-events-2-20261120/)
- [webapp-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/webapp-testing/SKILL.md)
- [screen-reader-testing](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/screen-reader-testing/SKILL.md)
