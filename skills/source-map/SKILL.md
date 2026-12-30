---
name: source-map
description: "Use when you need to trace a repository input through its handlers, saved state, and output using file and symbol references."
category: developer-tools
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
# Map an unfamiliar code path

Use when locating where an input, action, or error travels through a repository.

1. Start from a distinctive error, UI label, route, or symbol. Search the repository for that exact text.
2. Read the entry point and follow the registered handler, direct calls, state writes, and output.
3. Record each step as file + symbol + input/output. Include only boundaries needed to explain the requested behavior.
4. Compare declared settings with the code that reads them. Find the actual runtime selection or dispatch when several implementations exist.
5. Confirm uncertain links with a focused test or existing trace when available.

Return a compact path with the first relevant failure or unanswered boundary. Distinguish source-based inference from observed execution.

Example: button → request handler → saved setting → reload reader → rendered value. If the saved value is correct but reload shows the old value, inspect the read path before changing persistence.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
