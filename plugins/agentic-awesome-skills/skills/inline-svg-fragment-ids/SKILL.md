---
name: inline-svg-fragment-ids
description: "Fix repeated inline SVG instances that share clip paths, masks, or gradients. Verify per-instance IDs and rendered output when icons interfere."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [svg, frontend, design-system, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Inline SVG Fragment IDs

## Overview

Diagnose a reusable inline SVG that renders correctly alone and uses the wrong definition when another instance appears. Inline SVG siblings in the same document tree share that tree's ID space. A clip path, mask or gradient reference can resolve to the definition supplied by another instance.

## When to Use

- An icon's fill or clipping changes when another instance appears before it.
- A copied SVG or optimization step leaves repeated IDs in a list of inline icons.
- A component needs to keep fragment references stable across server rendering and hydration.

## Prerequisites

Inspect the emitted DOM and the component's inline or external rendering mode. Identify which definitions are instance-specific and which are intentionally shared. The worked fixture uses Python, Playwright, and installed Chrome.

## How It Works

### 1. Reproduce multiple mounted instances

Render two instances in the same tree with deliberately different definitions. Inventory the ID values and their consumers, including `url(#...)` in attributes or CSS, fragment-only `href` links, and any ARIA ID references tied to those elements. Check the emitted DOM after the relevant transform or hydration step. A single-instance screenshot cannot expose the collision.

### 2. Keep the definition and all its references together

Derive each instance's definition IDs from an identity that is unique in the containing tree. Update every dependent reference together, including one definition that uses another definition. A compile-time file prefix separates different SVG assets but can still repeat when one generated component mounts twice. If instances intentionally share an identical definition, emit it once and explicitly reference it.

For a React component, derive related resource IDs from a single `useId()` value when appropriate. Render the same tree on the server and client, and give separately hydrated roots distinct prefixes that match their own server output. Use trusted attribute assignment or the framework's escaping for emitted markup. Do not pass an unescaped ID into a CSS selector.

### 3. Verify structure and paint

Assert that each ID occurs once in the relevant tree and that each fragment points to the intended element. Check browser-rendered pixels or clipping geometry with multiple instances. Reverse the order and verify that every instance still paints its own shape. Test the actual server-to-client rendering path if changing generated IDs.

## Examples

Two status badges clip a colored square to opposite halves. With the same clip ID, both can show the left half. The [browser fixture](references/verify-inline-svg-clips.md) checks the four interior pixels before and after per-instance IDs and repeats the corrected measurement with reversed order.

## Limitations

- The fixture checks inline HTML SVG clip paths in Chrome. External images, external sprites, and shadow trees can resolve references differently.
- An ID repair does not correct the clip geometry, transforms, accessibility names, or unrelated CSS.
- One Chrome run does not verify SSR hydration, gradients, masks, or all supported browsers.

## Safety and side effects

The fixture renders synthetic geometric shapes in a temporary local browser profile and reads pixels from an in-memory screenshot. It requires no network, account, or production assets. A project repair changes the affected SVG definitions and their references together. Verify other consumers of shared definitions before editing.

## Sources and related skills

- [SVG 2 URL reference processing](https://www.w3.org/TR/SVG2/linking.html#processingURL)
- [SVG ID requirements](https://www.w3.org/TR/SVG2/struct.html#IDAttribute)
- [React useId and server rendering](https://react.dev/reference/react/useId#using-the-same-id-prefix-on-the-client-and-the-server)
- [Frontend design](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/frontend-design/SKILL.md) covers broader visual design decisions.
