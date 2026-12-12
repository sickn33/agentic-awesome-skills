---
name: git-advanced-workflows
description: "Review private Git history, backport fixes across releases, bisect a reproducible regression or recover a lost commit while preserving local work and protected branches."
risk: critical
source: community
date_added: "2026-02-27"
---

# Git advanced workflows

## When to Use

Choose a history operation for a specific goal. Use this guide for private branch cleanup, release backports, regression isolation, parallel worktrees or recovery of committed work. A clean history alone is a poor reason to rewrite shared commits.

## Prerequisites

Identify the local Git checkout, exact topic and base revisions, protected-branch policy, worktree owners and the history change or recovery requested.

## Network and side effects

Local inspection uses existing objects. A fetch contacts the remote. Rebase, cherry-pick and bisect change checkout state. Confirm scope before moving refs or publishing.

## Establish a recovery point

Read repository instructions and branch protection first. Confirm the working directory, branch, expected upstream, authorization and any operation already in progress. Start with read-only checks.

```sh
git status --short --branch
git worktree list --porcelain
git rev-parse --verify HEAD
git diff --stat
git diff --cached --stat
git log -8 --oneline --decorate
```

- Stop on an unexpected branch, detached HEAD, missing history or another person's in-progress operation. Use plain `git status` to identify the operation. Record the original commit and the current base as full object IDs.
- Inspect staged, unstaged, untracked, ignored and submodule work separately. A branch protects committed history only. Preserve local files and the index before changing either. An unrelated dirty checkout can stay in place while you inspect another revision with `git show`.
- Before a permitted rewrite, preserve the original tip under a new, unused local branch name and confirm it resolves to the recorded ID. Never reuse an existing backup name. A hotfix follows the same protected PR process as any other contribution.

## Select the operation

| Goal | Method | Stop condition |
| --- | --- | --- |
| Compare diverged branches | Inspect the merge base, then the left and right sides of the history | Incomplete ancestry or unexpected collaborators |
| Integrate shared changes | Follow the repository's merge policy on a topic branch | An outstanding review would be invalidated |
| Organize unpublished work | Interactive rebase on a verified private range | A merge commit, shared commit or unrelated change enters the range |
| Backport one fix | Cherry-pick a reviewed commit onto a fresh topic per target | Missing prerequisites, ambiguous merge parent or already-applied change |
| Locate a regression | Bisect between independently confirmed good and bad revisions | The symptom cannot be distinguished reliably |
| Rescue a lost commit | Inspect reflogs, then create a new branch at the verified commit | The object is missing or its contents are uncertain |

### Review a private series

Use `git merge-base HEAD origin/main` only after confirming that `origin/main` is the intended, current base. Inspect the resulting range with `git log --reverse --oneline origin/main..HEAD`. Adjust the ref to the project's actual base.

For an authorized interactive rebase, supply the verified upstream ID to `git rebase -i` on the private branch. Retain the order of dependent changes. Use `reword` for messages, `edit` to stop at a commit, `squash` to combine messages and `fixup` to fold a correction into the preceding change. Check autosquash pairings manually. A split must preserve the complete original patch across the new commits.

When a conflict occurs, inspect the current patch and both inputs. Stage only resolved paths and inspect `git diff --cached` before continuing the active operation. Never skip a commit because resolving it is difficult. An abort can discard conflict-resolution work, so preserve any useful edits and check which operation you own first.

Compare the original and revised series with `git range-diff`. Explain every changed or unmatched patch. A linear patch comparison cannot establish that merge resolutions survived.

Prefer a fresh topic to rewriting a published branch. A separately authorized topic rewrite must follow project policy and bind the `--force-with-lease` condition to the exact destination ref and previously reviewed remote object ID. A remote change invalidates that decision. Reconcile with collaborators instead of automatically refreshing the expected ID.

For a concrete review, assume `saved-tip` points at the private series before cleanup, `candidate` at the revised tip and `old-base` and `new-base` at the respective bases. Verify the four refs first.

```sh
git log --reverse --oneline old-base..saved-tip
git log --reverse --oneline new-base..candidate
git range-diff old-base..saved-tip new-base..candidate
git diff --check new-base...candidate
```

If the original contains a fix followed by a typo correction folded into the fix, the mapping may show one changed patch and one unmatched commit. Inspect the combined diff. On an unchanged base, `git diff --exit-code saved-tip candidate` should exit 0 for identical trees. Exit 1 means the content differs. A command error leaves the comparison unresolved.

### Backport and verify

Check the source commit's parents and diff. Inspect the surrounding API, schema and tests on each release. Start an isolated topic from the approved release tip. For a permitted ordinary backport, pass the verified commit ID to `git cherry-pick`. Preserve provenance, for example with `-x` for a public source commit. If conflicts prevent automatic attribution, record the source explicitly.

A file restored from an old commit is the whole file at that revision. Taking that snapshot can silently discard fixes already present in the release. For partial backports, review the actual changed hunks against the target, explain exclusions and check the resulting diff. On an empty result, verify whether the fix is already present or a conflict resolution lost the change.

Here `source-fix` names a reviewed, single-parent fix and `release-tip` the intended target. Compare actual lines with the target before carrying over a parser change.

```sh
git show --no-patch --format='%H %P %s' source-fix
git diff --name-status source-fix^ source-fix
git diff source-fix^ source-fix -- src/parser.c
git show release-tip:src/parser.c
git log --oneline release-tip -- src/parser.c
```

Expect one parent ID and a patch you can explain. A missing file at the target, a different API or a prior equivalent fix changes the backport decision. Include any tests and related files from the complete change inventory.

### Bisect one symptom

Use a clean disposable checkout with a known-good ancestor and a known-bad descendant. Confirm both endpoints with the same narrowly defined observation. Historical revisions and their build hooks can execute arbitrary code. Use an approved isolated environment without production access.

For an approved `git bisect start` in the disposable checkout, supply the bad commit followed by the good one. At each midpoint, distinguish a reproduced defect from an unrelated setup failure. For `git bisect run`, keep a reviewed harness outside the moving source tree. Return 0 for good, 1 for the specific failure and 125 for an untestable revision. Stop on a broken harness. A missing command can otherwise be classified as bad. Preserve `git bisect log` and finish the active session with `git bisect reset` after saving local changes.

Inspect the first suspect and its parents. If skips leave several candidates, report the range and the missing test evidence.

For example, a test runner returns 0 for a passing case, 1 for the specific regression and 2 when this revision lacks the required fixture. Translate that documented contract in the external harness. This fragment assumes `result` already contains the runner status.

```sh
case "$result" in
  0) exit 0 ;;
  1) exit 1 ;;
  2) exit 125 ;;
  *) exit 128 ;;
esac
```

Here 2 skips one revision. Anything unexpected stops the session so an infrastructure outage cannot silently move the failure boundary. Never classify a generic test-suite exit of 1 as this symptom without looking at the failure.

### Worktrees and recovery

Reuse an existing checkout when possible. For isolated work, confirm an unused path and a reachable base. For inspection, `git worktree add --detach` needs that path and the verified revision. For edits, use a unique new topic name. Worktrees share branch refs. Do not disturb a branch another user has checked out. Remove only a task-owned worktree once its users have finished, all local work is saved and its commits remain reachable.

For a lost tip, inspect `git reflog show HEAD` in the affected checkout and any available branch reflog. Compare candidate commits by timestamp, subject, parents and tree. Resolve the candidate to a full ID before any further ref movement. Preserve the verified commit under a new recovery branch without changing the existing checkout. Inspect the recovered diff before proposing integration.

Suppose a local branch pointer moved this morning. Inspect the history without restoring files or switching branches.

```sh
git reflog show --date=iso HEAD
git reflog show --date=iso refs/heads/topic
```

If the old entry still exists, inspect its exact object. For example, after resolving it to a reviewed full ID stored in `lost_oid`, use the following read-only checks.

```sh
git show --stat --format=fuller "$lost_oid"
git diff --name-status HEAD "$lost_oid"
git branch --all --contains "$lost_oid"
```

A containing branch may already preserve the commit. If none appears, a reflog entry is only temporary evidence. Ask before creating a recovery ref if that write is outside the task.

## Example

A fix for empty imports landed on the development branch after a parser refactor. Release A has the new parser. Release B still uses the old API.

1. Reproduce the empty-input failure on each approved release fixture and record both base IDs.
2. On A, review a direct backport and compare its diff with the original. Check empty, valid and malformed input.
3. On B, the same patch refers to a missing function. Stop the direct backport, identify the equivalent validation point and propose a narrow adaptation with the same three cases.
4. Return a separate source ID, target ID, changed behavior, test evidence and PR status for each release. Keep B marked unresolved until its adaptation is reviewed.

## Output

Return the original and revised IDs, operation chosen, preserved work, patch comparison, checks, unresolved conflicts and recovery reference.

## Limitations

Reflogs are local and entries can expire. Uncommitted files may never have become Git objects. A backup branch, clean diff or successful cherry-pick cannot prove behavior. State which evidence is missing and which checks actually ran. Publication, destructive cleanup and shared-history changes need their own authorization.
