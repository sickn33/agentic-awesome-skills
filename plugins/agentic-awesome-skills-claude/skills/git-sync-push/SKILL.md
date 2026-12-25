---
name: git-sync-push
description: "Interactive Git review, commit, and push workflow with explicit human confirmation, secret screening, and notebook diff filtering. Only invoke when the user explicitly requests /git-sync-push."
category: version-control
technologies: [git]
risk: critical
source: https://github.com/fengweijun-code/git-sync-push/tree/36223efc9e759a82538f9872cedadf18886d4276
source_repo: fengweijun-code/git-sync-push
upstream_commit: 36223efc9e759a82538f9872cedadf18886d4276
source_type: community
date_added: "2026-12-24"
author: fengweijun-code
license: MIT
license_source: https://github.com/fengweijun-code/git-sync-push/blob/36223efc9e759a82538f9872cedadf18886d4276/LICENSE
tags: [git, git-workflow, conventional-commits, jupyter-notebook, interactive]
---

# Git Sync & Push Workflow

## Overview

`git-sync-push` is a pure-Markdown, human-in-the-loop Git review, commit, and push workflow following the principle *"Automate execution, preserve human authority."* It automates inspection, secret pre-screening, `.ipynb` / lockfile noise filtering, and Conventional Commits drafting while deferring all Git writes until the user explicitly confirms commit scope, message, and target branch.

## When to Use

- Use **only** when the user explicitly invokes `/git-sync-push` or names `git-sync-push` directly; never auto-trigger during normal conversation.
- Ideal when you want explicit human approval over commit scope, commit message, and branch direction without installing scripts or plugins, especially in repositories containing Jupyter notebooks (`.ipynb`) or Markdown docs.
- For a higher-automation commit/PR flow with fewer prompts, use `smart-git-automation`. For script-backed isolated-index pushing, use `git-pushing`. For drafting a commit message only without committing or pushing, use `git-commit-message`.

## Prerequisites

- Local `git` CLI installed and configured (`user.name` and `user.email`) inside a Git repository working tree.
- Push authorization (SSH key, credential manager, or token already configured in Git) only if the user chooses to push to a configured remote. Steps 1–4 are strictly local and read-only; network access occurs only on `git push` in Step 5.

## How It Works

> **Guardrails**:
> - No Git writes (`checkout`, `reset`, `add`, `commit`, `push`) before Step 5 confirmations (leave index/branch untouched on cancel); never `--force`; never print raw secrets.
> - If asked to go back or revise an earlier decision before Step 5, jump back with zero Git writes.
> - Use the host's interactive choice tool (e.g., `ask_question`, `AskUserQuestion`) for prompts; otherwise present numbered chat options and wait for reply.
> - Match user language by priority: (1) current message, (2) dominant language of user's prior turns (ignoring pasted code/logs), (3) English.

### Step 1: Inspect & Summarize (Output directly)

1. **Abort on invalid/abnormal state**: Stop and inform the user if not inside a Git repo (`git rev-parse --is-inside-work-tree` fails), or if there are unmerged conflicts, an active `merge`/`rebase`/`cherry-pick`/`revert`, or a detached `HEAD`.
2. **Route by status** (`git status -sb` & `git remote -v`):
   - Note if local branch is `behind` or `diverged` from upstream so the user knows push may be rejected.
   - No changes and no unpushed commits (or no remote) -> Inform user everything is up to date (or local-only) and exit.
   - No changes, only unpushed commits (remote exists) -> List them (short hash + subject) and **jump to Step 4** *(push-only mode)*.
   - New changes and unpushed commits -> List pending commits in the summary and note they will be pushed together.
3. **Pre-screen secrets**: Check **staged** (`git diff --cached`), **unstaged** (`git diff`), **untracked** (`git ls-files --others --exclude-standard`), and **unpushed commits** for secrets (`.env*`, API keys/tokens, private keys). If found, warn with file path/location only (never raw values) and require the user to confirm exclusion/unstaging or abort before Step 5.
4. **Output summary**: State **current branch** and remote status at the top, group changed files by Added / Modified / Deleted (separating staged vs. unstaged if both exist), and summarize core changes.

### Step 2: Confirm Scope (if mixed) & Optional Full Diff

- **Only if partial staged changes coexist with unstaged/untracked files**: Ask whether to commit **staged changes only** or **all changes** before showing diffs or drafting the commit message. *(Otherwise default to all changes with no extra prompt.)*
- Ask whether to display all in-scope changes in full:
  - **No**: Proceed to Step 3.
  - **Yes**: Show all in-scope changes grouped by file (never truncate/fold code diffs; redact flagged secrets; wrap output containing backtick fences like `.md` in 4+ backticks or `~~~~`), then proceed to Step 3:
    - **Modified**: Read `git diff --cached` (staged-only) or both `git diff --cached` and `git diff` (all changes; if no commits yet, include full text of new staged/working files).
    - **Untracked** *(if in scope)*: Full text of each new text file.
    - **`.ipynb`**: Strip `execution_count`/metadata noise; show code and Markdown changes cell by cell (or note if only outputs/metadata changed).
    - **Lockfiles / Generated** (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `poetry.lock`, `uv.lock`, `Cargo.lock`, `*.min.*`): Path + `git diff --stat` only, unless full output is requested.
    - **Deleted / Binary**: Path and status only.

### Step 3: Commit Message

Draft a clear English Conventional Commits message matching the confirmed scope in a code block and ask how to proceed:

- **Confirm (Recommended)** -> Proceed to Step 4.
- **Modify** -> Revise per feedback and **re-confirm**.
- **Write manually** -> Wait for user's text; unless cancelled, use verbatim (do not alter) and proceed to Step 4.
- **Cancel** -> Abort with zero Git writes.

### Step 4: Target Branch

Check `git branch -a` and `git remote -v`, briefly list existing branches (and remotes if multiple exist), then confirm destination *(do not run `checkout` yet; if no remote, recommend option 3 or ask for a remote URL; if multiple remotes exist, confirm `<remote>`)*:

1. **Push to `<remote>/<current-branch>` (Recommended if remote exists)** -> Step 5.
2. **Switch / create branch and push** -> Match the user's branch name against existing branches:
   - *Normal mode (committing changes)*: If matched, plan checkout in Step 5 (if unpushed local commits exist on `<current-branch>`, warn that they stay behind when switching to another existing local branch); if explicitly new, plan `git checkout -b <name>` in Step 5; if unmatched and not explicitly new, prompt once to **create `<name>`**, **switch to a similar branch**, or **re-enter/cancel**.
   - *Push-only mode (no new changes, only unpushed local commits)*: Distinguish pushing current `HEAD` to a new branch (`git checkout -b <name>`) or another remote branch (`git push <remote> HEAD:<target>`) vs. switching to another existing local branch (warn that unpushed commits stay on `<current-branch>` and do not move with `checkout`, so either re-check from Step 1 or abort).
3. **Commit locally only** *(omit in push-only mode)* -> Step 5 (skip push).
4. **Cancel** -> Abort with zero Git writes.

### Step 5: Execute & Verify

*Stop immediately if any Git command fails (never push if checkout/stage/commit fails). In push-only mode, skip items 2–3.*

1. **Switch branch** *(only if confirmed in Step 4)*: Run `git checkout <branch>` (stop and warn on conflicts) or `git checkout -b <name>`.
2. **Stage & verify index**: If committing staged only, skip `git add`; otherwise run `git add -A`. Then unstage any excluded flagged secret files with `git reset -- <file>` (or `git rm --cached -- <file>` if no commits yet); if a file mixes secrets with needed edits, stop and ask the user to remove the secret first. Verify `git diff --cached --name-only` contains no flagged secrets and is non-empty before committing.
3. **Commit**: Always write the confirmed message as UTF-8 (no BOM) to a temporary file, run `git commit -F <temp-file> --cleanup=verbatim`, and delete the temporary file afterward.
4. **Push** *(skip if local-only)*: Push to the confirmed `<remote>` and target branch (`git push -u <remote> <target-branch>` if no upstream, or `git push <remote> HEAD:<target>` if pushing `HEAD` to another remote branch). If push fails after a new commit, explicitly report that **local commit succeeded (include Commit ID; no re-commit needed) while only push failed and why**, then ask how to proceed.
5. **Report**: Verify via `git status -sb` and `git log -n 1 --oneline`; concisely report Commit ID, message, target branch, and sync status.

## Examples

Illustrative interaction (not a live test transcript):

```text
User request: /git-sync-push
Inputs: Local repository on branch `main` with modified `README.md` and `notebooks/exp.ipynb`.
Expected result:
1. Agent summarizes branch (`main` -> `origin/main`), modified files, and secret scan status.
2. Agent asks whether to show full diffs (filtering `.ipynb` execution_count/metadata and wrapping `.md` diffs in 4+ backticks).
3. Agent drafts an English Conventional Commits message and prompts Confirm / Modify / Write manually / Cancel.
4. Agent lists branches and prompts for target branch (`origin/main`, switch/create, local-only, or cancel).
5. Only after confirmation, agent stages, commits via a temporary UTF-8 no-BOM file, pushes, and reports Commit ID and clean status.
```

## Limitations

- Pure Markdown instructions rely on agent adherence rather than hard-coded Git hooks; continue using `.gitignore` and server-side branch protection on critical repositories.
- Secret screening is heuristic model inspection and does not replace dedicated scanners (e.g., `gitleaks`).
- Does not automatically run `git pull`, `merge`, `rebase`, linters, or test suites, and does not split changes into multiple atomic commits.
- Does not run `git fetch` automatically in Step 1, so upstream `behind`/`diverged` warnings reflect the local repository's last fetched tracking state.

## Safety and side effects

- **Risk level (`critical`)**: In Step 5, after user confirmation, this skill modifies local Git state (`checkout`, `reset`, `add`, `commit`), writes and deletes a temporary commit-message file, and pushes commits to the user's configured Git remote over the network.
- **Zero writes before approval**: Steps 1–4 perform read-only Git inspections only. Cancelling or asking to go back before Step 5 leaves the working tree, staging index, and active branch unchanged.
- **No third-party data egress**: Only communicates with the Git remote configured in the repository when pushing; no telemetry, external APIs, or bundled scripts.

## Sources and related skills

- Upstream repository: [fengweijun-code/git-sync-push](https://github.com/fengweijun-code/git-sync-push) (pinned commit `36223efc9e759a82538f9872cedadf18886d4276`, MIT License).
- Related skills in this catalog: `git-pushing`, `smart-git-automation`, `git-commit-message`, `git-workflow`.
