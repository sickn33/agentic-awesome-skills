---
name: context7-auto-research
description: "Resolve a library in Context7 and retrieve documentation for the version used by the project."
risk: critical
source: community
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/91f46351be6f134f2d17711630708b2dd005bad4/skills/context7-auto-research/SKILL.md"
license_attribution: "Source lead: benedictking/context7-auto-research. Verify the exact source revision and terms for this guide. The project license alone does not establish a match."
---

# Context7 Auto Research

## When to Use

Resolve a library in Context7 and retrieve documentation for the version used by the project.

## Workflow

1. Read the project's manifest and lockfile to identify the exact dependency and version. Formulate a narrow question using the affected API name.
2. In the configured Context7 connector, resolve the library name and confirm the candidate matches the package and maintainer. Query the selected library for the API, version and runtime in use.
3. Compare the returned example with the installed types or public API. Cite the source and verify the proposed change using the relevant local check. If version-specific documentation is unavailable, state that gap and consult the official versioned docs.

## Example

For an API missing in an older dependency version, resolve the library and ask for the version from the lockfile. Confirm the result against the installed types.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/BenedictKing/context7-auto-research
