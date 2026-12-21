---
name: messageformat2-variable-contract-testing
description: "Use a pinned MessageFormat 2 formatter to verify caller variables, built-in plural selection, rendered text and diagnostics offline."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [messageformat, i18n, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ff2314c136b7035a1d0988e0bf31a3a8440be0b8/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2834. Code and third-party material have separate terms."
---

# MessageFormat 2 Variable Contract Testing

## Overview

Check a message's call boundary with a real MessageFormat 2 formatter. Compare the rendered result and diagnostic types. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when translation changes remove a variable binding or select an unexpected plural or fallback branch.
- Check the original committed text and grapheme policy independently before formatting it.

## Prerequisites

Supply one approved synthetic pattern, locale, caller variable map and explicit expected text and diagnostics. Use Node 24.22.3 and locally provisioned messageformat 4.0.0. Run in a disposable project with the reviewed dependency installed. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Fix the locale, variable contract and pinned dependency. Bound syntax and value sizes before compiling the pattern.

### 2. Perform the task

Compile with the default formatter functions. Compare exact rendered text and diagnostics, including U+2068 and U+2069 inserted for the bound string in the pinned fixture.

### 3. Verify the result

Retain tests for the valid binding, missing binding and malformed pattern. Record language-quality review and locale coverage separately.

## Examples

The template references name but the caller accidentally supplies other. The illustrative expected result is a `mf2_contract_mismatch` with the unresolved-variable diagnostic. Run `node verify.mjs --self-test` on the extracted reference. Audit the selected fixture or evidence with `node verify.mjs --audit evidence.json`.

## Limitations

- This profile covers a few locales and string or bounded integer variables. Custom functions, external resources and broader localization accuracy are outside it.
- Exact formatted strings vary with formatter and ICU versions. Keep those versions with the evidence.
- UTS 35 defines MessageFormat. Expected message text, caller variable names and diagnostic expectations come from the selected message contract.

## Safety and side effects

Use local patterns and synthetic caller values. Dependency provisioning is a separate trusted setup step. Formatting does not contact a translation service.

## Sources and related skills

- [Unicode UTS 35 Revision 76 MessageFormat](https://www.unicode.org/reports/tr35/tr35-76/tr35-messageFormat.html)
- [MessageFormat 4.0.0](https://www.npmjs.com/package/messageformat/v/4.0.0)
- [i18n-localization](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/i18n-localization/SKILL.md)
- [cinematic-ui-ux](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cinematic-ui-ux/SKILL.md)
