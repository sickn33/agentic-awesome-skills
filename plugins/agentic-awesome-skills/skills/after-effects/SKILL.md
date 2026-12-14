---
name: "after-effects"
description: "Use for after effects requests such as “write an After Effects expression”, “make a wiggle / loopOut / inertial bounce”."
risk: "safe"
source: "https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/SKILL.md"
source_repo: "iart-ai/motion-design-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/LICENSE"
---

# After Effects

## When to Use

This skill should be used when the user asks anything about Adobe After Effects — to "write an After Effects expression", "make a wiggle / loopOut / inertial bounce", "rig a control with a slider / null", "build a MOGRT / Essential Graphics template", "export AE to Lottie or Media Encoder"; OR to "export from After Effects", "export with transparency / an alpha channel", "fix a black background on export", "choose ProRes vs H.264", "which codec / what bitrate for 1080p / 4K", "stop H.264 disappearing from the Render Queue"; OR when "After Effects is slow / laggy / crashing / froze", "RAM preview won't play in real time", "AE is using all my memory / render takes forever", "how do I speed up After Effects"; OR to "organize my After Effects project", "relink missing footage", "fix broken links after moving files", "set a folder structure / naming conventions", "batch rename layers", or "write an ExtendScript / .jsx script". Covers expressions & rigging, export recipes, performance triage, and project hygiene.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-design-skills/tree/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects).

After Effects is GUI software, so this skill delivers knowledge and ready-to-paste assets — expressions, rig setups, export checklists, diagnostic flows, naming schemes, and ExtendScript — rather than a rendered file. It is a hub covering four domains; route to the matching reference for depth and complete recipes.

## Routing

| If the user wants to… | Go to |
|---|---|
| Write/debug an expression, rig sliders & nulls, build a MOGRT, export to Lottie | [`references/expressions.md`](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/references/expressions.md) (deep cookbook in [`references/expression-library.md`](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/references/expression-library.md)) |
| Choose a codec/container, export with alpha, fix a black background, set bitrate, recover H.264 | [`references/export-recipes.md`](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/references/export-recipes.md) |
| Fix slow/laggy previews, slow renders, crashes, freezes, out-of-memory | [`references/performance-triage.md`](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/references/performance-triage.md) |
| Organize the project, relink missing footage, set naming/folders, batch-automate with .jsx | [`references/project-hygiene.md`](https://github.com/iart-ai/motion-design-skills/blob/1af52293e16d104cf95e2f56f8b13b73a1e5d476/skills/after-effects/references/project-hygiene.md) |

The `.jsx` automation scripts live in `scripts/`.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Expressions & rigging · Export recipes · Performance triage
