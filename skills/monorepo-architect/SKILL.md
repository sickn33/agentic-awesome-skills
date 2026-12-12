---
name: monorepo-architect
description: "Design workspace boundaries, dependency graphs and affected-build checks for a monorepo. Use when migrating packages or investigating slow or incomplete CI."
risk: safe
source: community
date_added: "2026-02-27"
---

# Monorepo architecture

## When to Use

Plan a multi-package workspace, untangle a dependency cycle or check whether incremental builds cover shared changes. For one slow task, profile that task before proposing a repository migration.

## Prerequisites

Gather workspace manifests, build targets, lockfiles, CI definitions and the comparison base for affected tasks.

## Map the work

1. Read the workspace manifest, lockfiles, build definitions and CI entry points. Identify package owners, release units and the package manager already in use. Preserve existing tools unless a migration is requested.
2. Draw the package graph and task graph separately. Include generated clients, shared configuration, code generation and test fixtures that cross package boundaries without imports.
3. Mark forbidden dependencies and cycles. Propose a boundary with a named owner and public interface. Demonstrate which dependency edge disappears before extracting another library.
4. For each task record input files, upstream outputs, tool versions, environment dependencies and declared outputs. Exclude credentials and private artifacts from caching. Keep external cache writes off unless explicitly authorized and isolated by trust level.
5. For a tool change, compare the current runner with the smallest viable alternative on the same dependency chain. Document migration order, an incremental rollback point and what would justify the switch.

## Example

A workspace has `web → ui → tokens` and `api → schema`. The web client is generated from `schema`, but no import points to it.

| Change | Tasks that must be considered |
| --- | --- |
| A token value | Rebuild tokens, UI and web. Run the relevant component and consumer tests. |
| A schema field | Regenerate both clients, then build and check API and web consumers. |
| An unknown shared build input | Fall back to the full pipeline until the input is modeled. |

An import-only calculation misses the web client after a schema edit. Add an explicit generation dependency and verify a deleted schema field invalidates the previously cached client.

## Validate the proposal

Compare a clean full build with the incremental plan for a leaf edit, shared edit, rename, deletion, toolchain change and an unchanged rerun. Check output content and failures as well as task counts. Report the affected set, missed dependencies, noisy invalidations and remaining uncertainty.

## Output

Return the package and task graphs, ownership boundaries, invalidation cases and a migration or rollback plan if change is justified.

## Network and side effects

Local builds can write outputs and caches. Review what leaves the workspace before enabling any shared cache or external runner.

## Limitations

Keep required checks in place until the comparison establishes coverage. Missing base history, unknown inputs or a failed graph calculation call for a full run. A cache hit alone cannot establish correctness.
