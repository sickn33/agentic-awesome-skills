# How to choose AI agent skills for a development project

Start with a change you can test. Choose a skill whose instructions produce the evidence you need at this stage of the work. For a bug, that might be a reproducible failure. For a code review, it might be a finding another developer can verify against a specific line.

## Which skill fits the task?

Suppose a customer renames a project. The edit form says “Saved”, but the list still shows the old name. The same bug can call for different skills as the investigation progresses.

| What you know | AAS skill to inspect | What to ask the agent for |
| --- | --- | --- |
| The report lacks steps to reproduce it | [systematic-debugging](https://aaskills.tech/skill/systematic-debugging/) | Trace one rename through the save request and the next list read. Identify where the old value first returns. |
| You can reproduce the stale list | [test-driven-development](https://aaskills.tech/skill/test-driven-development/) | Show a regression test that fails on the stale title, then passes after the fix. |
| A teammate has proposed a patch | [code-review-checklist](https://aaskills.tech/skill/code-review-checklist/) | Check the changed lines, impact on other users and missing tests. Give evidence for each finding. |
| The patch needs project checks | [lint-and-validate](https://aaskills.tech/skill/lint-and-validate/) | Identify the configured checks, report their results and flag any that could not run. |

These are editorial examples. A project using Next.js may also need a [review of cache behavior and navigation](nextjs-app-router-code-review.md). For a landing page with a different goal, see [marketing skills](marketing-skills.md).

## How do I compare two candidates?

Use a category for the outcome and add a technology when the implementation
depends on it. If the stale list is in a React web app, start with
**Frontend** and **React**. If the failure is in cache invalidation on the
server, clear the frontend filter before searching for the cause. See
[worked Core searches](aas-core.md#search-examples-for-ambiguous-requests).

Read each [catalog entry](https://aaskills.tech/core/), then inspect the source folder for the exact revision you plan to use. Check which inputs the skill expects, what tools it would use, and what it says to do when evidence is missing. Review [scripts, permissions and licenses](security-and-antivirus.md) before enabling either candidate.

Try this request in a test project with a reproducible issue.

> Compare systematic-debugging and test-driven-development for the stale project title. I can supply the failing steps and a local test fixture. Tell me which procedure to try first, what it would verify and what it cannot establish. Leave files unchanged.

If the agent already has a failing regression test, asking it to invent a second test may add little. If you have only a screenshot, ask it to reproduce the symptom before it proposes a fix. To evaluate the skill itself, try the same task in a fresh session without it, keeping the model, tools and starting code fixed. Compare the evidence each run produced.

## How do I build a skill stack?

A stack records the skills your agent selected for a project. Use [local AAS Core](aas-core.md#ask-the-agent-to-choose-the-stack) when you need to repeat or review that selection across several tasks.

1. Give [Codex](codex-cli-skills.md) or [Claude Code](claude-code-skills.md) the intended result, constraints and permission to inspect the relevant project files.
2. Ask the agent to identify the project's capabilities, search the catalog for each, compare plausible candidates and report gaps. For the rename example, make sure the agent considers the framework, stored data, user interface and tests.
3. Have the agent choose exact IDs and call `compose_stack` and `inspect_stack`. Check the rationale, catalog version and project target before saving `aas-stack.json`.
4. Validate the manifest and [preview the plan](aas-core.md#validate-and-preview-the-plan). Inspect the [separate installer preview](aas-core.md#use-the-reviewed-selection) before approving any installation. Repeat the rename and check the list after navigation and reload.

The [hosted plugin for Codex and ChatGPT](https://aaskills.tech/plugins/aas-core/) can help compare candidates without a local setup. Some entries are available for discovery only. Keep private code out of queries. The plugin cannot inspect your local repository or install files.

If your team already uses the skills CLI, [compare AAS and skills.sh](aas-vs-skills-sh.md) to decide when you need a project lockfile, a stack manifest or both.

## When should I skip a skill?

For a one-off explanation, ask a direct question. For a rule that must hold on every commit, use an automated check in the project. If a candidate requires credentials or a service you cannot authorize, choose another procedure or work from a sanitized example. A skill alone cannot supply missing permissions or prove that a change works.

For persistent instructions, see [skills, system prompts and MCP tools](skills-vs-mcp-tools.md). If a client loads too many instructions at once, see [context overload recovery](agent-overload-recovery.md).
