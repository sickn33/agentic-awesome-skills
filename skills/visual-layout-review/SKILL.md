---
name: visual-layout-review
description: "Use when you need to assess the visual hierarchy of a screen or mockup for a concrete user task. Inspect emphasis, grouping, alignment, realistic content and narrow-screen layout, then..."
category: agent-tooling
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["reasoning", "blackice", "agent-discipline"]
---
# Review visual hierarchy and layout

Use when the user asks for design feedback or a visual improvement to a screen, mockup or interface. Start from the actual image or rendered view and the action a person is trying to complete.

1. Locate the primary information and control for that action. Identify what draws attention first and what competes with it. Refer to visible text and positions so the reader can find the issue.
2. Trace the reading order from heading to value or action. Check whether labels sit with their values, related controls form a recognizable group, and spacing signals a meaningful change of section. Compare prominence with the importance of each item to the task.
3. Inspect realistic states when available. Try a long name or amount, a narrow screen and a relevant empty or error state. Record the size and state actually seen. Treat predictions from a single static screenshot as predictions.
4. Rank findings by their effect on the task. Give the element, observed consequence and smallest design change that addresses it while preserving the existing design language. For example, if a refund total looks like help text and a secondary promotion dominates the view, adjust their relative emphasis.
5. When asked to make changes, compare the same view and content before and after. Verify the primary action is visible and the revised layout still works at the observed widths. For a critique alone, deliver the prioritized findings.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `rea-curation-20261204`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
