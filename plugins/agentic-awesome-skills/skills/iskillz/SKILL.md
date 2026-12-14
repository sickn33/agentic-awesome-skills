---
name: "iskillz"
description: "Turn API docs (markdown, e.g. a mkdocs site, from a git repo or a local folder) into an installable tree of agent skills: a root SKILL.md with the API's core concepts and linked subskills for each task."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/iskillz/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/iskillz/LICENSE"
---

# iskillz: API docs → skill tree

## When to Use

Turn API docs (markdown, e.g. a mkdocs site, from a git repo or a local folder) into an installable tree of agent skills: a root SKILL.md with the API's core concepts and linked subskills for each task, so agents load only the part of the API a task needs. Use when the user wants to make a skill from API documentation or install a generated skill tree. Also use when working in a project that needs a library, SDK or API you have no skill for and whose docs are large or unfamiliar (the user names it, or the code starts depending on it): fetch its docs, build its skill tree and install it into that project.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/iskillz/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/iskillz). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Large API docsets bloat an agent's context and mix concerns. This skill
turns a docs tree into a **skill tree** that agents navigate like a person
navigates the docs: start at the root, open only the subskill for the task.

Run the script with Python 3.11+ (`python` instead of `python3` on
Windows). Nothing to install first: on its first run it installs its own
dependencies into a private virtualenv (`~/.cache/iskillz/venv`, about a
minute), then reuses it:

```bash
python3 <skill-dir>/scripts/skilltree.py <command> ...
```

`<skill-dir>` is this skill's directory (the one holding this file). The
script runs from any directory: relative paths are relative to where you run
it.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

From another project: an API skill on demand · Pipeline · Who does the judgment steps
