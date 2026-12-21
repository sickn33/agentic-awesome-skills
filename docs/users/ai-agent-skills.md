# AI skills for coding agents

**AI skills are reusable instructions for tasks you give a coding agent.** A prompt describes the job at hand. A skill records the steps you want the agent to follow each time. The instructions live in a `SKILL.md` file, sometimes alongside scripts, examples and reference files.

Suppose a CSV import splits `"Rome, Italy"` into two columns. The right skill depends on the stage of your work.

| Task | Skill to inspect | What to check in the result |
| --- | --- | --- |
| Find where the extra column appears | [Systematic debugging](https://aaskills.tech/skill/systematic-debugging/) | A failing input and evidence of the first incorrect parsing step |
| Prevent the bug from returning | [Test-driven development](https://aaskills.tech/skill/test-driven-development/) | A regression test that fails before the fix and passes afterwards |
| Plan support for another CSV dialect | [Concise planning](https://aaskills.tech/skill/concise-planning/) | A checklist covering the parser, existing files and compatibility tests |

[Browse the skill catalog](https://aaskills.tech/core/), [compare candidates for a development project](choosing-agent-skills.md) or [choose your coding agent](#start-with-a-tool-specific-guide).

## A practical first example

For a failing test, inspect [`systematic-debugging`](../../skills/systematic-debugging/) and its bundled files, then use the [setup guide for your agent](#start-with-a-tool-specific-guide). Give the agent a concrete task:

```text
Investigate this failing test. Use the reviewed debugging skill to reproduce the
failure, identify its cause, propose a minimal fix, and rerun the relevant tests.
```

The observable result is a reproduced failure, an explained change and test output. Installing a skill alone does not establish that the task succeeded.

## Write a small SKILL.md file

Create a folder named `check-csv-import` in your agent's skills directory and save this example as `SKILL.md` inside it. For a Codex project the path is `.agents/skills/check-csv-import/SKILL.md`.

```markdown
---
name: check-csv-import
description: Use when reviewing a CSV importer for incorrect field splitting.
---

Read the parser and the tests before suggesting changes.
Compare a plain row with a row containing a quoted comma.
Report the expected and observed field counts for each row.
If you cannot run the parser, label the observations as unverified.
```

Ask your agent to use `check-csv-import` on the rows `1,Rome` and `2,"Rome, Italy"`. Each row should yield two fields. If the second produces three, ask for the failing test and the parser location before approving a fix.

## How AAS Core helps

For Codex and Claude Code, **AAS Core** lets your agent search and read the local catalog, choose skills for your project, and record its selection for review. Follow [Codex setup](codex-cli-skills.md) or [Claude Code setup](claude-code-skills.md) to connect it. For Cursor, follow the [direct installation guide](cursor-skills.md).

The agent uses `compose_stack` to record exact IDs in `aas-stack.json`; the CLI validates that selection and previews a plan before any separate installation. AAS does not scan your repository, choose skills, call a remote model, or write project files through MCP.

## What to look for in an AI agent skill system

- **Explicit input boundary**: is project analysis performed by the coding agent and passed as a reviewable profile?
- **Agent-owned selection**: can the coding agent search and read every skill before choosing exact IDs?
- **Reproducibility**: can the chosen IDs be pinned to a catalog identity and replayed without a metadata eligibility gate?
- **Durable desired state**: can the approved selection be recorded independently of the agent conversation?
- **Preview before change**: can the system validate the manifest and produce an exact plan without changing the target?
- **Source and compatibility evidence**: are provenance, risk, host support, and distribution boundaries explicit?

## When Agentic Awesome Skills is a good fit

[Agentic Awesome Skills](https://aaskills.tech/) (AAS), formerly **Antigravity Awesome Skills**, is an open-source library of these instructions for Codex, Claude Code, Cursor and other coding agents. Its canonical source is [sickn33/agentic-awesome-skills](https://github.com/sickn33/agentic-awesome-skills). Original code uses MIT. Original written content uses CC BY 4.0, with imported skills retaining their own notices. See [sources and licenses](https://aaskills.tech/trust/).

- You use Codex or Claude and want the agent to choose a focused stack for a real project.
- You want complete local search and inspection without repository scanning or remote-model calls by AAS.
- You need a reviewable `aas-stack.json` and CLI validation and planning before target changes.
- You also value a broad catalog and multiple distribution options around the Core workflow.

## When a smaller curated repo may be better

- You only want a fixed, vendor-maintained shortlist and do not need project-aware composition.
- You prefer selecting and invoking individual skills manually.
- Your host does not yet have an AAS Core adapter and direct distribution is sufficient.

## Start with a tool-specific guide

- [Claude Code skills](claude-code-skills.md)
- [Cursor skills](cursor-skills.md)
- [Codex skills](codex-cli-skills.md)
- [Gemini CLI skills](gemini-cli-skills.md)
- [Codex plugins and Claude Code packs](plugins.md)

## Compare catalogs and distribution models

- [Agentic Awesome Skills vs skills.sh](aas-vs-skills-sh.md)
- [`agentic-awesome-skills-vs-awesome-claude-skills.md`](agentic-awesome-skills-vs-awesome-claude-skills.md)
- [`best-claude-code-skills-github.md`](best-claude-code-skills-github.md)
- [`best-cursor-skills-github.md`](best-cursor-skills-github.md)

## Quick recommendation

- Choose **AAS Core** if you want complete local catalog access, agent-owned selection, reproducible stack composition, and a preview plan.
- Choose direct distribution if you already know the exact skills you want or your host does not support the Core path.
- Choose a smaller curated repository if a fixed editorial shortlist matters more than complete catalog access and durable desired state.
