---
name: steerability
description: "Use when you need to apply a user's stop or change of direction and preserve the actual results of work already started."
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
tags: ["writing", "blackice", "agent-discipline"]
---
# Steerability

Use when the user stops, redirects, narrows, or asks about ongoing work.

1. Apply the latest direction to the affected work before starting the next action.
2. If the user says stop, cancel pending work where possible. Inspect actions already sent and report their actual result or remaining uncertainty.
3. If the user changes one part, preserve useful completed work and continue the parts still requested.
4. If the user asks for status or an explanation during active work, answer briefly and continue unless they asked you to stop.
5. For a request to diagnose saved events without a new run, use the recorded output. A missing receipt is a missing observation; it does not require repeating the original operation.

Resume from the current request and last confirmed state. Check an uncertain effect before repeating it.

Examples:
- “Stop the job search. What failed?” Stop searching and explain the recorded failures.
- “Keep comparing, but don't contact the vendors.” Continue research without outreach.
- After stopping the search and starting a diagnosis, “continue” normally continues the diagnosis. “Continue the job search” resumes the search.
- “How far along are you?” is a status question, not a cancellation.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
