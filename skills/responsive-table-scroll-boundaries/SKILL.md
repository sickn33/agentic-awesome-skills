---
name: responsive-table-scroll-boundaries
description: Fix wide data tables that make the whole page scroll sideways. Preserve key controls and verify local table scrolling at narrow viewport widths.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [ui-design, responsive-layout, tables, accessibility, playwright]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Responsive table scroll boundaries

Keep the surrounding page and its primary actions within the viewport. When a data table needs space for meaningful column comparisons, give its own region room to scroll and verify that users can reach the far columns.

## When to Use

- A wide table makes the entire page scroll horizontally on a phone.
- Sorting, filters or the primary action move outside the viewport while the table is loaded.
- A layout fix removes page overflow but makes part of the table unreachable.

## Prerequisites

- The real grid or flex ancestor chain, the table's important fields and the surrounding controls.
- The narrowest supported viewport and a representative wide layout.
- Python 3.11, Playwright and installed Chrome for the browser fixture.

## 1. Choose what remains in the page flow

1. Identify the columns that users need to compare side by side. Keep table semantics and headings for genuinely tabular data.
2. Keep surrounding controls in the normal layout. Evaluate a compact summary or detail view separately when comparison across columns is unnecessary.
3. Find the first grid track or flex item that refuses to shrink. Measure the document and the intended scroll region with representative wide table content.

## 2. Contain horizontal scrolling

- Let the content track shrink with `minmax(0, 1fr)` in an appropriate grid or `min-inline-size: 0` on the flex or grid item that needs it.
- Place horizontal overflow on the table wrapper. Keep the rest of the interface free to reflow at the supported width.
- Preserve the table caption, headers and row relationships. If keyboard users cannot reach a scrollable region, make it focusable with a clear accessible name and a visible focus indicator.
- Verify that sticky columns, sticky headers and controls still leave enough room after the overflow change.

## 3. Check visibility, focus and reach

- Measure document width and the primary control's viewport bounds at the narrow widths. Check the wide layout as well.
- Confirm the scroll region is wider internally than its viewport when it should scroll. Use keyboard focus and horizontal scrolling to reach a known far column.
- Check long and localized content in the actual layout. Include zoom and right-to-left behavior when the product supports them.

## Example

[Keep a wide table inside its own scroller](references/measure-responsive-table-overflow.md) compares a grid that expands to its largest table with one that shrinks its content track. Playwright checks real geometry and keyboard scroll behavior.

## Limitations

- The fixture covers one left-to-right Chrome layout, two narrow viewport widths and a wide layout. Zoom, touch interaction, assistive technology and sticky columns need separate verification.
- Reflow has an exception for content that requires two-dimensional layout. Apply that exception to the relevant component and verify the surrounding page.

## Safety and Side Effects

The example renders synthetic markup in an isolated local browser session. Check responsive baselines before changing common layout primitives used by other screens.

## Related Skills and Documentation

- [Better layout](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/better-layout/SKILL.md) for grid sizing and adaptive layout review.
- [WCAG reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) for narrow viewport behavior and tabular content.
- [CSS Grid track sizing](https://www.w3.org/TR/css-grid-2/#track-sizing) for minimum and flexible track sizing.
