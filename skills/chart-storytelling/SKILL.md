---
name: chart-storytelling
description: "Use when you need to calculate the relevant values, create a labeled static chart, and compare it with the source data."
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
# Tell a story with a chart

Use when a chart can clarify a comparison, trend, distribution, or relationship in supplied data.

1. Read the rows or cells and identify the question the chart should answer.
2. Calculate the needed values. Keep units, time period, denominator, and treatment of missing data explicit.
3. Choose a line for ordered time, bars for category comparison, or a scatter plot for paired numeric values.
4. Label the axes and the comparison that matters. Keep an observed pattern separate from a causal explanation.
5. Save the chart in the requested format, inspect the rendering when available, and compare plotted values with source rows or totals.

Deliver the chart with a source note and a short explanation. Include a small data table or text alternative when useful.

Example: show monthly enrollment as a line and mark missing months as gaps; a line interpolated across them would imply values you do not have.

If rendering fails, repair the chart source or use an available renderer. If no renderer works, provide the underlying values and clearly identify any unrendered source.

Workflow reference: [Data Scrollytelling](https://github.com/microsoft/cat-agent-skills/blob/189409b5be6caf7c83bfaac1857044e72b053dbe/submissions/scrollytelling-data/SKILL.md) ([MIT](https://github.com/microsoft/cat-agent-skills/blob/189409b5be6caf7c83bfaac1857044e72b053dbe/LICENSE)); adapted for BLACKICE.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
