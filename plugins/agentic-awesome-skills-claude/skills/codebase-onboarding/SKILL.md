---
name: codebase-onboarding
description: Onboard a developer to a repository using Ontoly graph summaries. Use
  when asked to explain a new codebase, identify entrypoints, map packages, or suggest
  first files to inspect.
license: AGPL-3.0-only
compatibility: Portable Agent Skills format; requires Ontoly CLI and MCP-capable or
  CLI-capable coding agent.
metadata:
  ontoly.skill.version: 1.3.3
  ontoly.min.version: 1.3.3
  ontoly.capabilities: ExplainArchitecture, FindEntrypoints, GraphStatistics, FindFeatureOwner,
    EvidencePack
  ontoly.category: onboarding
  ontoly.enhancement: LLM Enhancement
  ontoly.deprecated: 'false'
source_repo: 0xsarwagya/ontoly
source_type: community
source: community
date_added: '2026-09-21'
risk: unknown
---
## When to Use

<!-- AAS modified the selection guidance and example on 2026-12-12. -->
- Use when a new contributor needs a first tour of entry points, key modules and call paths in an Ontoly-indexed repository.

# Codebase Onboarding

Use this skill when the user asks for codebase onboarding using Ontoly evidence.

## Required Workflow

Follow [the shared Ontoly workflow](reference/workflow.md), [graph evidence rules](reference/graph.md), [MCP usage](reference/mcp.md), [best practices](reference/best-practices.md), and [fallback rules](reference/fallbacks.md). Frontmatter version requirements supersede older 1.0.0 labels in companion notes; verify installed capabilities before use.

## Ontoly Capabilities

Use these capabilities first: `ExplainArchitecture`, `FindEntrypoints`, `GraphStatistics`, `FindFeatureOwner`, `EvidencePack`.

## Output Contract

Return:

- answer or plan
- capabilities invoked
- graph evidence with node ids, edge types, source spans, and graph hash when available
- confidence: high, medium, or low
- fallback reason if repository files were inspected

## Boundaries

Do not implement compiler, query, MCP, SDK, or business logic in the skill. Do not search repository files until Ontoly cannot answer or evidence must be confirmed.

## Resources

- [Examples](examples.md)
- [Prompt template](templates/repository-onboarding.md)
- [Capability notes](reference/capabilities.md)

## Learn more

- Documentation: https://ontoly.xyz/docs
- This skill on the web: https://ontoly.xyz/skills#codebase-onboarding
- All Ontoly Agent Skills: https://ontoly.xyz/skills
- Install via skills.sh: https://www.skills.sh/?q=0xsarwagya/ontoly


## Examples

> I just joined the team. Where should I start to understand how a new order is stored?

Use the available Ontoly graph to identify the entry point, service and persistence layer. Confirm the path in source and point to a test that exercises it.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.
