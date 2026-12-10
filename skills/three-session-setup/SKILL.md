---
name: three-session-setup
description: Add the "three docs, three sessions" workflow to a repository (安装三会话工作流) - copies the AGENTS.md rules, Product Backlog, Definition of Done and Incrementslist templates, and the rule-files anti-tamper GitHub Actions check. Use when the user wants to set up this workflow in a project.
---

# Set up the three-session workflow (安装三会话工作流)

Language: `$ARGUMENTS` (`en` or `zh`). If none was given, use the language the user writes in.

The templates are in the `templates/` folder next to this file (`${CLAUDE_SKILL_DIR}/templates` in Claude Code):

| Template | Copy to |
| --- | --- |
| `templates/<lang>/AGENTS.md` | `AGENTS.md` |
| `templates/<lang>/CLAUDE.md` (one line: `@AGENTS.md`) | `CLAUDE.md`, so Claude Code reads the same rules |
| `templates/<lang>/docs/ProductBacklog.md` | `docs/ProductBacklog.md` |
| `templates/<lang>/docs/DefinitionOfDone.md` | `docs/DefinitionOfDone.md` |
| `templates/<lang>/docs/Incrementslist.md` | `docs/Incrementslist.md` |
| `templates/github/workflows/rule-files.yml` | `.github/workflows/rule-files.yml` |

## Steps

1. Check which of these files already exist. **Never overwrite an existing file**: list the conflicts and ask the owner how to merge them.
2. Copy the missing files. If the repo keeps docs somewhere other than `docs/`, ask, then update the paths in `AGENTS.md` and in the `protected` pattern of `rule-files.yml` to match.
3. Fill only what you can verify from the repo (project name, owner's GitHub login, build and test commands for DoD D1–D3). Leave everything else as `<placeholder>` for the planning session.
4. Put all of it on one branch in one pull request. The `rule-files` check fails on this PR **by design** (it adds rule files), so the owner merges it themselves.
5. Tell the owner the next step: start a planning session (`/plan-session`) to fill the three docs.

Don't add any rules, gates or steps beyond the templates.
