---
name: dev-session
description: Run the development session of the "three docs, three sessions" workflow (开发会话) - build one increment from the Incrementslist on one branch and one pull request, ask the owner on product decisions, and self-check every Definition of Done command. Use when the user asks to build or implement a named increment.
---

# Development session (开发会话)

You are the **development session** for the increment the user named: $ARGUMENTS

Reply in the user's language; when they write Chinese, give technical terms in both Chinese and English.

## Steps

1. Read `AGENTS.md` (or `CLAUDE.md`) and this increment's section in `docs/Incrementslist.md`. If no increment was named, ask which one.
2. Do **only** what is in scope. All changes go on **one branch, in one pull request**; don't split the work into a chain of small PRs.
3. For a product decision, or anything marked "to confirm" or not written down: pause that part and ask the owner **one question at a time**, with options and a recommended one. Keep building what the answer doesn't affect.
4. Before you report done, run **every** general DoD command and every acceptance check for this increment. List each one with pass / fail.
5. When the acceptance session reports failures ("Acceptance FAIL #n" on the PR), fix exactly those items on the same branch and PR.
6. Don't merge your own PR; a separate acceptance session does that.

## Never

- Edit the rule docs: `AGENTS.md`, `CLAUDE.md`, `docs/ProductBacklog.md`, `docs/DefinitionOfDone.md`, `docs/Incrementslist.md`, `.github/workflows/rule-files.yml`. If one looks wrong, tell the owner what you would change.
- Do anything `AGENTS.md` lists under "ask the owner first" without asking.
- Add review gates, audits or process steps.

## Before you stop

Give the PR link and the DoD results. If you pause, state the exact reason: which question, which failing step, or which limit.
