---
name: fp-information-findability
description: "Use when you need to build labels, categories and search routes from concrete retrieval tasks. Use for information architecture, navigation, taxonomies, skill discovery, terminology mismatch..."
category: architecture
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["first-principles", "blackice", "first-principles"]
---
# Organize Information for Retrieval

Use this method when users cannot locate information that already exists or when a growing collection needs a useful structure. Begin with the questions users ask and the distinctions they recognize. Treat categories, labels and search aliases as routes to an item, not as a complete theory of the domain.

## Primitives

A retrieval task has an information need, a query or browsing cue, candidate items and a success condition. An item's canonical identity can remain stable while it appears through several routes. The author's terminology may differ from the user's vocabulary. Similar words can refer to different tasks.

## Procedure

1. Collect representative retrieval tasks, including exact-title searches, natural descriptions and browsing from a broad need. Use real queries or concrete task scenarios where available.
2. Identify the distinctions required to choose the correct item. Separate topic, action, audience, format and current status when they answer different questions.
3. Choose a primary organization that supports the common tasks. Add alternate routes through tags, aliases or cross-links without creating duplicate authoritative copies.
4. Write labels that predict destination content. Test ambiguous labels against nearby alternatives and replace internal implementation language unless users need it.
5. Construct a small retrieval set with expected relevant destinations and plausible distractors. Include synonymous phrases, short queries and cross-domain terms.
6. Inspect the actual results and the route required to reach the needed detail. Check ranking, missing items, excessive candidate lists and misleading matches.
7. Revise the smallest responsible metadata or structure. Keep deep content available on demand rather than placing the entire collection in every entry point.

## Worked example

A reasoning library contains methods for unit economics, cash timing and pricing response. A user asks why revenue rose while the business ran out of cash. A category named financial performance may contain all three but does not identify the needed method.

Add a retrieval phrase such as profit versus cash to the cash-timing entry and retain its stable identity. For a query about discount break-even, route to pricing response. Test both against unrelated accounting items. The objective is that the user or agent finds the right operation, not that every query returns the maximum number of entries.

## Output and check

Return the organization, canonical item identities, labels and alternate routes, plus observed retrieval cases. Check that additions improve relevant retrieval without making unrelated tasks trigger the same large set.

## Failure boundary

A tidy hierarchy does not establish findability. Avoid forcing one item into duplicate copies merely because several categories apply. Search metadata must describe actual content; adding popular keywords can make retrieval worse.

## Reference

[GOV.UK: Learning about users and their needs](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs) supports organizing around evidenced needs rather than assumptions.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `first-principles-20261127`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
