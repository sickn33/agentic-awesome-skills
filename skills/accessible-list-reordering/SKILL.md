---
name: accessible-list-reordering
description: Add click and keyboard alternatives to list dragging. Verify order, boundary controls, focus and status after each move.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [ux-design, accessibility, drag-and-drop, keyboards, playwright]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/5175c1194cfff5745b577b301748e15baefb4a49/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2816. Code and third-party material have separate terms."
---

# Accessible list reordering

Give users a way to change list order without dragging. Keep the resulting order, focus and feedback consistent across pointer and keyboard actions.

## When to Use

- Tasks, attachments or dashboard widgets can change position only by dragging.
- A keyboard user loses focus when a moved row reaches the first or last position.
- Click, keyboard and drag actions leave different order or status in the interface.

## Prerequisites

- The supported move operations and any group or position constraints.
- A reusable item identity and a known help or status message for a completed move.
- Python 3.11, Playwright and installed Chrome for the local example.

## 1. Map drag destinations to accessible actions

1. List what dragging can accomplish, including moves across groups and long distances.
2. Choose native buttons for adjacent positions, or a named destination chooser when users need to move farther.
3. Provide a single-pointer path using clicks or taps and verify that keyboard activation reaches the same result.

## 2. Keep the moved item operable

- Route each input method through the same order update and render the new accessible reading order.
- Keep focus on an available control associated with the moved item. When the previous control becomes disabled at a boundary, put focus on the nearest usable control for that item.
- Give each move control a visible label and enough item context in its accessible name. Keep disabled boundaries apparent.
- Report the new position in a concise status message. If persistence can fail, restore the confirmed order and announce the failure through the application's normal status path.

## 3. Test the complete interaction

- Compare the actual item order for drag, simple pointer and keyboard actions from the same initial state.
- Move an item to a boundary and assert both disabled controls and the focused element after rendering.
- Try a long move or group change if the original drag interface supports it. Test assistive technology announcements on representative devices when needed.

## Example

[Move the same item three ways](references/verify-reorder-input-parity.md) compares a drag-only list with a list that also accepts a click or keyboard activation. It checks the resulting order, focus and position feedback.

## Limitations

- The fixture covers one short list in Chrome, one adjacent move and one boundary. Real touch devices, assistive technology speech, cross-list movement and persistence need separate tests.
- A list with filtered or hidden items needs an explicit mapping between visible positions and persisted order.

## Safety and Side Effects

The example reorders only synthetic items in a browser page. For an existing product, validate the real mutation boundary and its failure feedback before enabling new controls.

## Related Skills and Documentation

- [Better accessibility](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/better-accessibility/SKILL.md) for general keyboard, focus and alternative input guidance.
- [WCAG dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) for alternatives to dragging.
- [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) for updates that can be announced without moving focus.
