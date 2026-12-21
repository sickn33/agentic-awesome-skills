---
name: git-name-status-path-parsing
description: "Read Git changed paths without losing quoted names or rename endpoints. Use for CI routing, change reports, and tools that consume git diff output."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [git, tooling, ci, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e2ac1f04d1c9a1b04d5e1b4ffa33ed82069636f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3149. Code and third-party material have separate terms."
---

# Git Name-Status Path Parsing

## Overview

Turn Git change output into status records without breaking on spaces, quoted names, or renames across directories. A changed-path consumer that takes the last field can quietly miss the old directory and keep its checks or generated files stale.

## When to Use

- A CI path filter misses deletions, or a move triggers checks for only one of two affected components.
- A script splits Git output on whitespace and mishandles Unicode or names with spaces.
- A Git automation needs separate decisions for old and new paths instead of a human-readable diff.

## Prerequisites

Know the comparison endpoints, whether the tool should recognize renames or copies, and how it should handle names it cannot represent. The worked fixture needs Python and Git with `git init -b` support.

## How It Works

### 1. Select endpoints and output explicitly

Resolve the intended snapshots before reading the diff. To represent the changes introduced by a branch relative to its shared ancestor, compare the merge base with the head. To compare two complete trees, pass those two endpoints. Use `git diff --name-status -z <old> <new> --` and explicitly configure rename or copy detection when it matters. Keep the output as bytes until records have been framed. Check Git's exit status before treating an empty stream as an empty diff.

### 2. Parse records by status

Read NUL-terminated fields. Ordinary changes have a status and one path. Rename and copy statuses have a similarity score followed by the source and destination paths. A modification may carry a dissimilarity score under applicable options. Preserve the status and both ordered paths. Reject truncated streams and statuses outside the caller's contract. Resolve decoding deliberately for the host or preserve path bytes where the downstream interface supports them.

### 3. Route changes and test the real consumer

Decide whether a move affects both owners even if a downstream build reads only the destination. A deletion has no file to open in the new tree. A copy retains its source and may be handled differently from a rename. Pass filenames as arguments with the relevant literal-path handling when later commands consume them.

Use fixture pairs with spaces or Unicode, a cross-directory rename, at least one single-path record, and a same-commit comparison. Compare the actual routed owner sets as well as the parsed record list. Embedded tabs and newlines need fixtures on a filesystem that supports them.

## Examples

A synthetic commit moves `library/old name.txt` to `reports/résumé 2026.txt`. Routing only the destination misses the library owner. The [worked Git fixture](references/verify-name-status-paths.md) uses real Git output and checks both endpoint paths.

## Limitations

- The fixture checks commit-to-commit output with exact rename detection and a defensive parser for common statuses.
- Different rename thresholds can legitimately represent the same change as a removed path and an added path.
- Submodule internals, copy heuristics, non-UTF-8 paths, and paths illegal on Windows need testing in their own environment.

## Safety and side effects

Inspect real snapshots without updating refs or the working tree. The worked fixture creates commits only inside a new disposable local repository, assigns a synthetic author, and requires no network or credentials.

## Sources and related skills

- [git diff name-status and NUL fields](https://git-scm.com/docs/git-diff)
- [Git machine-readable diff format](https://git-scm.com/docs/diff-format)
- [Pre-release review](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/pre-release-review/SKILL.md) covers broader change inspection.
