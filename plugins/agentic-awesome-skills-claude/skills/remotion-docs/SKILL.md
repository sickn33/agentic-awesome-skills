---
name: remotion-docs
description: Search Remotion documentation
version: 4.0.526
source_repo: remotion-dev/skills
source_type: official
source: remotion-dev
date_added: '2026-09-21'
risk: unknown
license: NOASSERTION
license_source: "https://github.com/remotion-dev/skills/blob/bbb139d5ba3709b1ffeb27184e9579c681230a08/skills/remotion-docs/SKILL.md"
license_attribution: "The source is remotion-dev/skills. Upstream issue #31 requests license clarification. Verify redistribution rights for this guide and the bundled files separately from video creation rights."
---
## When to Use
- Use when an implementation depends on a Remotion API signature, option or example that needs checking against the documentation.

This skill teaches you how to discover and read current Remotion documentation.
If this is not relevant, load Remotion Best Practices instead.

## Searching the docs

Use the search box at <https://www.remotion.dev/docs/> with public API names or concepts. If interactive search is unavailable, follow the documentation links from that page. Keep project details private. Only fetch HTTPS pages under the official documentation path.

## Fetching a page as Markdown

Append `.md` to any Remotion docs URL to retrieve its Markdown source (saves tokens):

```
https://www.remotion.dev/docs/use-video-config.md
https://www.remotion.dev/docs/sequence.md
https://www.remotion.dev/docs/lambda/rendermediaonlambda.md
```

## Workflow

1. Search the official documentation for the concept or API you need.
2. Pick the most relevant URL(s) from the results.
3. Fetch each URL with the `.md` suffix.
4. Implement using the current documentation rather than memorized API knowledge.


## Examples

> Does the installed version support this option on a composition?

Identify the exact package version. Check the corresponding API documentation and local type definitions. Report the supported signature and any version discrepancy.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.
