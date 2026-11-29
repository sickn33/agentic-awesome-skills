---
name: "prove-it"
description: "Run the smallest real check before claiming work is done, show the evidence, and state what was checked and what was not. Use before saying done, fixed or passing."
category: "workflow"
risk: "none"
source: "https://github.com/DeadInternetStudios/100x-engineer-skill"
source_repo: "DeadInternetStudios/100x-engineer-skill"
source_type: "community"
license: "MIT"
license_source: "https://github.com/DeadInternetStudios/100x-engineer-skill/blob/66fed571e8a69e9aab4b159c19101bc55355c925/LICENSE"
author: "DeadInternetStudios"
upstream_commit: "66fed571e8a69e9aab4b159c19101bc55355c925"
date_added: "2026-11-29"
tags: [verification, testing, quality, evidence]
---

# Prove It

## Overview

A claim without a check is a guess. Before you say done, run the check.

Most bad "done" messages share one shape: the work probably is fine, and nobody can tell from the message whether it was ever tried. This skill is the habit that fixes that. It picks the smallest check that fits the claim, runs it, shows the evidence, and states plainly what the check covered and what it did not.

Scope note, said honestly: `verification-before-completion` in this catalog is the stricter tool. It is a hard gate that refuses any completion claim without fresh verification evidence. Use it when you want that gate. Use prove-it when the open question is which check fits this claim, and how to report the result without overstating it. The two agree on the core rule: evidence before claims.

## When to Use

- You are about to write done, fixed, works, passing or ready, in a reply, a commit message or a pull request.
- You are about to commit or open a PR and have not run anything since the last edit.
- The user asks "is it tested" or "does it work" and the honest answer needs evidence behind it.
- A check cannot run in this environment, and you need to say exactly what is unverified instead of glossing over it.

## Prerequisites

- Nothing. No files, tools, accounts, connectors or network access. The agent uses whatever test, build or run commands the project already has.
- This skill is the standalone member of the 100x Engineer Skill suite (see Sources). The suite's other skills optionally use the free MIT `100x` command line tool, which adds a clock, screenshots, a second-model judge and reports. This skill does not need the tool, and it does not need any other skill.

## How It Works

### 1. Establish the inputs

Name the claim in one sentence: what exactly is supposed to work now. "The login fix is in" is not a claim. "A user with a wrong password now sees the error message instead of a blank page" is. If you cannot name the claim, you are not ready to check anything.

### 2. Perform the task

Pick the smallest check that could prove the claim wrong, and run it after the last edit:

| Claim | Smallest real check |
|---|---|
| A bug is fixed | Reproduce the bug on the old code, then show it gone on the new code |
| Code changed | The failing-then-passing test, or the existing suite for that area |
| A build or config change | Run the build or the command the config controls |
| Something visual | A screenshot, actually looked at, not just taken |
| A refactor changed nothing | The same tests, same results, before and after |
| Words only (docs, copy) | Say so. The check is names, links and commands spelled right |
| Data or migration | Row counts or a spot check against the source, before and after |

Reading the code again is not a check. If the smallest check is expensive (a full end-to-end suite), run the cheap one now and name the expensive one as unverified, with the command that would run it.

### 3. Verify the result

Read the full output, not just the exit line. Then report three things: what was checked, on what (this commit, this machine), and what was not checked. If you used a formal check, say whether it was exhaustive, bounded or sampled, and on what model. End with one plain sentence, like: "Ran the 42 unit tests on this commit, all pass; the export flow is not checked."

Score yourself before you send. Five questions, all five yes means you may say done:

1. Did I name the claim in one sentence?
2. Did a real check run after my last edit?
3. Can the reader see the output, or where it lives?
4. Did I state the scope (what the check covered, on what)?
5. Did I name anything that is still unverified?

A no on 2 means do not say done yet. A no on 5 usually means the message is about to overclaim.

## Examples

Illustrative example, written for this skill, not a measured test:

```text
User request: "fix the login bug"
Agent reply: Fixed. The wrong-password case showed a blank page; the new test
test_wrong_password_shows_error failed before the change and passes now.
Full suite: 42 passed. The reset-password email is not checked, it needs a
mail server this machine does not have.
```

The same message done badly: "Fixed the login bug, should work now." Nothing in it is checkable: no test named, no output, no scope. "Should" is the tell.

## Limitations

- It cannot create a check that does not exist. If a project has no tests and no build, the honest output is that sentence, plus what would settle the claim.
- A screenshot proves appearance at one size and one state, not behavior.
- A formal check covers the model it ran on, not the whole application.
- It does not judge whether the work was worth doing, only whether the claim about it is backed.

Common mistakes it exists to prevent: reporting green results from before the last change; a new test that also passes on the broken code (always watch it fail first, or say you did not); a screenshot taken but never looked at; checking only the happy path; and treating effort spent as evidence.

## Safety and side effects

Pure reasoning and reporting, risk none. The skill sends no data anywhere, needs no accounts, and changes nothing by itself. It runs only checks the project already has. If a check itself would be destructive, paid or external (a migration against a real database, a deploy), name that before running it and get the user's go-ahead, exactly as you would without this skill. Keep secrets and private output out of the report.

## Sources and related skills

- Upstream: [DeadInternetStudios/100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill), file `standalone/prove-it/SKILL.md` at commit `66fed571e8a69e9aab4b159c19101bc55355c925`, MIT license (copy included in this folder as `LICENSE`).
- Related in this catalog: `verification-before-completion` (the hard gate for completion claims), `test-harness` (tests where green has to mean something), `requesting-code-review` (checking work before merge).
