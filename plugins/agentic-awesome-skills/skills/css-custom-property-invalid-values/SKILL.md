---
name: css-custom-property-invalid-values
description: "Diagnose CSS layouts and themes that lose styles after custom property substitution. Verify typed registration, inheritance, and fallbacks in a real browser."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [css, frontend, design-tokens, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# CSS Custom Property Invalid Values

## Overview

Trace a declaration that wins the cascade and becomes invalid after its custom property value is substituted. For example, a component that uses a length token for its grid gap can lose the gap when a theme provides a color token. The raw value can still appear in the inspector and the stylesheet can still parse.

## When to Use

- A declaration containing `var()` is present but gives the computed initial or inherited value.
- A missing design token falls back correctly, while a present token with the wrong type breaks spacing, color, or sizing.
- You are introducing a typed `@property` registration or changing whether a component token inherits.

## Prerequisites

Use the emitted stylesheet, the component in its actual theme or scope, and the intended contract for the token. The worked fixture needs Python, Playwright, and installed Chrome.

## How It Works

### 1. Inspect the token and the property that consumes it

Record the winning declaration and use `getComputedStyle(element).getPropertyValue('--token')` and the consuming property's computed value on the same element. Compare a missing token, a known valid value, and a token populated with the suspect input. Test the computed value or actual layout. A parse-time support check that accepts a declaration containing `var()` cannot validate the value each element eventually supplies.

A `var(--token, fallback)` fallback handles a missing or guaranteed-invalid custom property. An unregistered property with a value like `purple` is valid as custom-property text. If substitution makes a length-only declaration invalid, the consuming property uses its inherited or initial value as appropriate. The cascade does not return to an earlier declaration of that property.

### 2. Repair the token contract

Fix a bad token at its source when it should never contain that value. If the supported browsers and the token's API call for a registration, choose a syntax, whether the value inherits, and a computationally independent initial value that matches the syntax. Compare valid, missing, and invalid overrides both within and outside a themed scope. For an inherited registered token, an invalid override can resolve to the parent's computed token.

Check existing registrations before registering a shared name. Registration affects other consumers of the name. Validate consumer-specific ranges separately, because a signed length can satisfy `<length>` while a gap still requires a nonnegative length. Treat older-browser behavior as a separate compatibility path.

### 3. Verify the rendered result

Compare the baseline and repair in a real browser. Include a neighboring element outside the affected theme and the intentionally valid override. Measure the actual spacing when a computed keyword such as `normal` obscures the used value. Test the emitted styles for the browser targets the product supports.

## Examples

A card uses `gap: var(--card-gap, 24px)`. One theme accidentally sets the token to `purple`. The expected result under a typed length contract is the registered initial 24 pixels outside the theme, or a valid inherited gap inside it. The [browser fixture](references/verify-token-computed-values.md) compares this with the ordinary unregistered token.

## Limitations

- A typed registration can change inheritance and other existing consumers' behavior. It does not repair a missing or misplaced theme selector.
- The Chrome example covers a grid gap and one token type. It does not establish support for the product's browser matrix, shadow-root interactions, or every shorthand and animation.
- Source-level design token checks establish valid input data. They cannot by themselves prove which CSS declaration supplies the final value in the browser.

## Safety and side effects

The fixture renders synthetic markup in a temporary local browser profile. It uses no account or external page. An application repair edits the shared token or its registration. Use an agreed component and theme scope and verify other consumers before editing.

## Sources and related skills

- [CSS Variables and invalid values](https://www.w3.org/TR/css-variables-1/#invalid-variables)
- [CSS Properties and Values API](https://www.w3.org/TR/css-properties-values-api-1/#computed-value-time-behavior)
- [Design token alias validation](https://github.com/sickn33/agentic-awesome-skills/blob/a6570e0ceb15210137110cd19a5dbf0ad338de73/skills/design-token-alias-validation/SKILL.md) covers references in source token data.
