# Agentic Awesome Skills vs skills.sh

Use **skills.sh** to discover skills across publishers, compare install activity or manage skills through the `skills` CLI. Use **Agentic Awesome Skills (AAS)** when you want to inspect a release catalog and have your agent propose a project-specific selection you can validate and preview locally. You can use both during the same evaluation.

## What does each project offer?

| Decision | Agentic Awesome Skills | skills.sh |
| --- | --- | --- |
| Where can I look for skills? | Search the [AAS catalog](https://aaskills.tech/core/) or browse [all IDs](https://aaskills.tech/directory/) in the published collection. | Browse the [directory and leaderboard](https://www.skills.sh/), topics and publisher pages. |
| What does the order tell me? | The web catalog shows text matches. AAS Core does not rank skills. The agent inspects candidates and chooses exact IDs. | The [leaderboard](https://www.skills.sh/docs) uses installation telemetry from the CLI. Popularity alone cannot establish suitability for a project. |
| How can I share a selection? | Review an [AAS Core manifest](aas-core.md#the-stack-manifest) with its catalog identity and targets, or choose a packaged [plugin](plugins.md). | Create or share a [pack](https://www.skills.sh/docs/packs) to install a group of skills together. |
| What can I reproduce? | Validate `aas-stack.json` against its catalog and preview the local plan. Installation is a separate step. | Use the [skills CLI](https://github.com/vercel-labs/skills#commands) to restore project skills from `skills-lock.json` or check for updates. |

## Can I compare the numbers on the two sites?

[AAS Research](https://aaskills.tech/research/#methods) counts each skill ID in the web catalog once. An installation count on skills.sh measures activity. A skill installed many times still contributes one entry to the AAS total if it has one ID there. Use the [downloadable AAS data](https://aaskills.tech/research/catalog.json) to check catalog coverage by category.

## Which should I use for a real project?

Suppose you want Claude Code to review a Next.js route. If the framework publisher has guidance you want to follow, start on skills.sh, open the repository behind the listing and check its version assumptions. If you need a review plan for your particular application, ask Claude Code to compare the AAS entries [nextjs-app-router-patterns](https://aaskills.tech/skill/nextjs-app-router-patterns/) and [code-review-checklist](https://aaskills.tech/skill/code-review-checklist/) with other plausible matches.

Try the [same review task](nextjs-app-router-code-review.md) with each candidate. Did the agent check both the detail page and the list after a rename? Did it cite a changed line and explain how to reproduce a stale title? Use those observations to choose a procedure.

## Can I move a selection between the two?

Treat the two files as separate records. AAS Core checks catalog IDs and targets in a proposed stack. The skills CLI uses its own lockfile to restore project skills. To compare an entry you found in both places, check the repository, revision, full folder and license. Matching names alone cannot establish that two copies are identical.

Before installing, inspect any scripts and decide which project directory or agent should receive the skill. Follow the [AAS review checklist](security-and-antivirus.md) or the [skills CLI documentation](https://www.skills.sh/docs/cli), including the telemetry settings.

## Where can I find a curated list for Claude Code?

If you want to browse skills by team or topic before choosing a source, see [AAS vs VoltAgent Claude Code Skills](agentic-awesome-skills-vs-awesome-claude-skills.md). That guide walks through checking the upstream repository and comparing two copies of a skill.

## Sources and scope

The AAS project maintains this comparison. We checked the [skills.sh documentation](https://www.skills.sh/docs), [FAQ](https://www.skills.sh/docs/faq) and [open-source CLI](https://github.com/vercel-labs/skills) on December 21, 2026. The comparison covers documented workflows. We have no head-to-head performance measurements.
