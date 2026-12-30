---
name: document-comparison
description: "Use when you need to compare two document versions and locate changes to wording, obligations, dates, amounts, or conclusions."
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
tags: ["documents", "blackice", "agent-discipline"]
---
# Compare document versions

Use when comparing two drafts, editions, or revisions.

1. Identify both versions from their filenames, dates, or supplied labels.
2. Read the relevant text in each. Align equivalent headings or passages; page numbers can move between versions.
3. Identify additions, removals, and replacements. Separate wording changes from changes to obligations, scope, dates, amounts, or conclusions.
4. Check each material change in both sources and keep a location for each side.

Deliver a table with the topic, old wording or meaning, new wording or meaning, and practical effect. Quote only the short text needed to locate the change.

If a scan, appendix, or one version is unreadable, continue comparing the readable sections and name the missing comparison. A text extraction alone does not establish changes to layout, tracked changes, or comments.

Example: changing “may submit by June 1” to “must submit by June 1” changes the obligation even though the date is unchanged.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
