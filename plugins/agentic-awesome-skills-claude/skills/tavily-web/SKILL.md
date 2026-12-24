---
name: tavily-web
description: "Search the web and extract source material with an already configured Tavily connector."
risk: critical
source: community
date_added: "2026-02-27"
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. Earlier material, software and supporting files are outside this declaration."
---

# Tavily Web

## When to Use

Search the web and extract source material with an already configured Tavily connector.

## Workflow

1. Convert the request into two or three focused queries. Exclude confidential terms and keep any domain or freshness constraints explicit.
2. Inspect the active Tavily connector and call its search operation with a bounded result count. Open the strongest primary documents using the available extraction operation. Confirm titles, dates and the exact passage supporting each claim.
3. Return a short synthesis with direct source URLs. Identify queries with thin or conflicting results. Stop before a crawl, paid action or broader extraction unless authorized.

## Example

Search for the official release notes for a package version, then extract the upstream announcement and confirm the breaking-change date.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/BenedictKing/tavily-web
