---
name: exa-search
description: "Use an available Exa search connector for semantic discovery and verify the resulting sources."
risk: critical
source: community
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/91f46351be6f134f2d17711630708b2dd005bad4/skills/exa-search/SKILL.md"
license_attribution: "Historical entry for exa-search. Trace the original author and obtain terms for the guide before reuse."
---

# Exa Search

## When to Use

Use an available Exa search connector for semantic discovery and verify the resulting sources.

## Workflow

1. Describe the type of document you need in natural language and include relevant terms, domains or dates where the connector supports them.
2. Search with a bounded result count and inspect the titles and URLs. For similar-content requests, provide a public seed page and check that retrieved results satisfy the actual similarity criterion.
3. Retrieve content for the strongest documents only. Verify material claims against those pages, retain their dates and URLs, and report when snippets are the only available evidence.

## Example

Find public postmortems about queue backlogs from the last year. Open the strongest results and verify that the reported dates and incidents match the brief.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/BenedictKing/exa-search
