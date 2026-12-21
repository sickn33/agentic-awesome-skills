# How to find Claude Code skills on GitHub

For a failing test in Claude Code, start by reading the instructions for [systematic-debugging](https://aaskills.tech/skill/systematic-debugging/). If the cause is already known and you need to preserve the fix, compare [test-driven-development](https://aaskills.tech/skill/test-driven-development/). For a pull request, inspect [code-review-checklist](https://aaskills.tech/skill/code-review-checklist/).

## Which repository should I open?

| What you want to inspect | Repository | What to look for |
| --- | --- | --- |
| Examples published by Anthropic | [anthropics/skills](https://github.com/anthropics/skills) | A sample folder structure and the terms for the particular example |
| References from other development teams and the community | [VoltAgent/claude-code-skills](https://github.com/VoltAgent/claude-code-skills) | A link to the original publisher and its current instructions |
| A community directory for different Claude clients | [karanb192/awesome-claude-skills](https://github.com/karanb192/awesome-claude-skills) | The client each entry targets and the setup it expects |
| A release catalog Claude can search locally | [sickn33/agentic-awesome-skills](https://github.com/sickn33/agentic-awesome-skills) | The exact skill ID, its files and a proposed stack you can review with [AAS Core](aas-core.md) |

Agentic Awesome Skills maintains this comparison. We checked the linked repositories on December 21, 2026. A recommendation in a directory is a starting point for your own [review of the source and license](security-and-antivirus.md).

## How do I test a candidate in Claude Code?

Choose a small project with a known failure. For example, a test passes alone and fails after a second test changes the current time zone. Give Claude both tests without revealing the cause and ask it to reproduce the difference before editing files.

A useful result shows the order of the tests, identifies where the time zone changes and checks whether restoring it resolves the failure. If Claude cannot run the tests, ask which observation would confirm its hypothesis. Compare the evidence from each candidate using the same project and permissions.

Follow [Claude Code setup](claude-code-skills.md) for a local project selection or [install one reviewed skill](getting-started.md#install-one-skill-from-github). To compare discovery and installation tools, see [AAS vs skills.sh](aas-vs-skills-sh.md).
