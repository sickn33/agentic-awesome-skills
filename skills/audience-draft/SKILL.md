---
name: audience-draft
description: "Use when you need to write a complete message or short document for its reader, purpose, and requested tone."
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
# Draft for a specific audience

Use when writing a message, paragraph, or short document for a named reader or purpose.

1. Identify the reader, the point they need to understand, and any action they should take. Use supplied context and choose a reasonable tone when the user leaves it open.
2. Lead with that point or action. Put the supporting facts beside it; remove background that does not help the reader.
3. Keep names, dates, amounts, and promises consistent with the supplied facts. Use a clear placeholder only for a missing fact that must appear in the draft.
4. Read the draft as its recipient: can they tell what happened, what is being asked, and when it matters?

Return complete, copy-ready text. List unresolved placeholders separately so they are easy to replace. If the user also asked to send it, continue through the available sending tool and check the result; a saved draft alone does not fulfill that action.

Example: for a delayed delivery, state the new date, the reason the reader needs, and the requested response. Avoid a long account of internal work.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
