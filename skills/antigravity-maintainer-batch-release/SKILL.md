---
name: antigravity-maintainer-batch-release
description: "Run protected AAS maintainer sweeps, PR merge batches, resumable review, immutable distribution, Core checks, and scripted releases. Use for repository maintenance, main alignment, CLI/MCP/Workbench changes, or release work; not ordinary contribution tasks."
risk: critical
source: self
date_added: "2026-07-18"
---

# Antigravity Maintainer Batch Release

## When to Use

Use for AAS maintainer sweeps, PR repairs and merge batches, runtime/catalog releases, installed maintainer-skill alignment, and public deployment verification. Ordinary contributors do not need maintainer privileges.

## Operating sequence

1. Preserve dirty work. Use an isolated current-main checkout. Read the exact-base AGENTS.md, `.github/MAINTENANCE.md`, `package.json`, and [maintenance contract](references/maintenance-contract.md). Mandatory tools must exist on that base; never import retired procedures from another checkout.
2. For a source PR batch, inventory its PR numbers, start `npm run maintenance:cycle -- start` on clean current main before content analysis/review, and follow the [complete cycle](references/maintenance-cycle.md). The runner measures source maintenance without a release; finish it before release preparation. For a release-only task or a sweep with no PRs, start an explicit empty cycle with `--prs none` and verify it before preparation. Triage the full authorized scope. Repair source PRs, run the component plan, review the entire tracked `skills/<skill-id>/**` subtree, and inspect relevant advisories. Do not substitute a heuristic score for semantic review.
3. Use `maintenance:cycle merge`, which delegates to `merge:batch`, or invoke `npm run merge:batch` directly when no source cycle applies. These share the sole merge authority; do not run both for the same merge. Keep strict protected main and admin enforcement. Safe analysis may precede review; merge still requires current checks and either real Tessl review or exact-head maintainer attestation. Private signed receipts may reuse unchanged content/context review. Preserve owner-only sensitive-change and protected-base fork-ledger restrictions.
4. Use guided intake to collect all blockers, then resume with a private external `--state-dir`. Record each blocker once; after two equivalent unproductive checks, continue independent work. Re-fetch PR state and protection every time. Continue independent PRs after a blocked PR; report failures. Follow the cycle reference’s deterministic failure codes and bounded read retries. Never repeat a write with an unknown outcome, steal an active state lock, or reuse stale CI evidence. Do not rewrite PR metadata, automatically retry base drift, or use GitHub auto-merge.
5. Ordinary source merges generate ephemeral validation state only. Tracked distribution snapshots and contributor credits refresh in the protected release PR; no ordinary canonical-sync PR is required. The trusted-base owner-only contract permits narrow no-release lockfile replica repairs and Codex marketplace manifest hotfixes. Other generated paths stay release-owned.
6. Before an authorized publication attempt, run `release:rehearse -- X.Y.Z --state-dir /absolute/private/completed-cycle` on a clean committed descendant of verified main (including a topic branch for diagnosis). This runs the shared local candidate pipeline in a disposable clone without pushing, tagging, publishing or modifying the source/cycle state; see the full local rehearsal contract. A passing rehearsal does not authorize publication. Use the private `--candidate-dir` receipt/promotion flow in the contract to preserve the tested commit and avoid repeating local preparation when its exact source and toolchain remain current. When authorized, use `release:prepare` and `release:publish`. Preparation creates the local release commit, packs its exact sealed tree, runs the complete test suite against that candidate, and pushes only if it passes; do not duplicate its suite with diagnostic preflight. Merge the prepared release PR through protection. Check exact-commit CI and CodeQL, create or reuse the tag, and wait for the immutable candidate before creating the GitHub Release. Pages consumes the same tested bytes unchanged. Main may advance while the released commit remains protected ancestry.
7. For compatible catalog-only publication, use the independent catalog workflow and immutable revision/SRI. Preserve offline operation, rollback and agent-owned selection. Do not bump or republish runtime just to update catalog data.
8. Finish a source batch with `maintenance:cycle verify` on exact main CI/CodeQL after all other source-cycle actions. Outside the owner-only exceptions, public distribution snapshots remain at the last release. For releases, complete the full-release-alignment gate in the contract, including actual public bytes and live surfaces. Report personal MCP configuration and session reload separately. Update installed maintainer skills from the adopted canonical source, preserving unrelated installations.

Use the release entry template at the top of the repository's `CHANGELOG.md` for new runtime releases. Preparation and rehearsal validate the target entry before creating a release branch. GitHub publication and the site build use the same changelog entry.

On `strict: true` main, [consolidate three or more independent, conflict-free reviewed PRs](references/maintenance-cycle.md#consolidate-three-or-more-reviewed-prs) using `npm run pr:consolidate`. Bind every original to its reviewed full 40-character SHA after complete-tree review and intake. For an authorized release, include the target changelog entry before opening the consolidated PR. Preserve original PR/head provenance and contributor trailers. Re-review the final assembled head and require its full protected checks before merging the single PR through `merge:batch`. After verifying the merge on protected main, close each original using `maintenance:cycle close` with its exact head and merged replacement rationale. Verify the full original cycle before release preparation.

GitHub Release and Pages are the default complete publication target. Use `release:publish -- X.Y.Z`, then `release:finalize` for Pages, both legacy passes and hosted verification. `release:verify -- --version X.Y.Z` defaults to `github-site` and marks npm and registry-backed local hosts as `not-requested`. The legacy `--skip-npm` flag is equivalent to the default. Explicitly authorized npm publication uses `--publish-npm` and requires the exact npm workflow to succeed before GitHub Release creation. Use `--target npm` to verify that distribution explicitly.

## Examples

Prepare safe analyses without merging:

```sh
npm run merge:batch -- --prs 123,124 --prepare-only
```

After actual semantic review, persist the evidence and merge:

```sh
npm run merge:batch -- --prs 123,124 --state-dir /absolute/private/state --reviewed-head FULL_40_CHARACTER_SHA --reviewer maintainer --review-evidence 'Complete bundle, provenance, safety and limitations reviewed'
```

Use real IDs, paths and a full immutable SHA. The state directory must already exist, be privately owned and mode 0700, and be outside source checkouts.

## Validation

Read [component validation](references/component-validation.md) and the [maintenance contract](references/maintenance-contract.md) for exact checks, release proof, catalog compatibility and timing methodology. Required checks remain `pr-policy`, `pr-evidence`, `source-validation`, `artifact-preview`. Unknown/shared/policy changes receive full validation. CI may overlap only the full plan’s complete unsharded script suite and isolated web coverage/build after successful prerequisites, as defined in the component guide; every ordered result remains mandatory. Blob-filtered checkouts retain full history and fetch required bytes on demand. Pinned Turborepo may reuse complete web coverage/typecheck/compile results through the existing free GitHub cache quota; current-commit metadata, prerender, final verification and the complete repository script suite remain fresh. Pin the same exact Node patch in cached CI jobs and scope persisted caches by the stable userland/toolchain identity, never by a cloud kernel. Follow the component guide for inputs, output-integrity checks, cache trust and diagnostic HIT/MISS receipts. No paid CI or remote cache is activated. The complete unsharded script suite may schedule its 26 reviewed isolated groups with up to four workers (two in CI), then run every remaining group sequentially; failures drain active children and fail closed. Follow the component guide and retain the full inventory digest.

## Limitations

This skill grants no additional publication or messaging authority. Tessl unavailable means `manual-review-required`, not a passing review. Jev, SkillSpector and timing reports are advisory. Never use direct main push, admin bypass, mutable artifact identity, PR-controlled review receipts, or invented native-client reload proof. Local timings do not establish whole-cycle improvement.

Consult [scanner interpretation](references/skillspector.md) when triaging SkillSpector and [Core preview acceptance](references/core-preview.md) for runtime changes.

Follow [public surface verification](references/public-surfaces.md) for catalog, Pages and legacy redirect changes.

For CSV security intake, distinguish historical/generated duplicates from current canonical defects. Never execute skill Markdown or external setup as a triage shortcut. Dossiers must include containing nested skill trees; use reviewed test fixtures and inert source comparisons for executable documentation examples. Record each finding disposition and its evidence before release.

Before creating a release tag, inventory and audit every canonical npm lockfile, including bundled applications and templates; a clean root/web audit does not cover nested dependencies. Recheck live security alerts after source merges and immediately before tagging. Treat newly created alerts as new work before publication.


## Mandatory release cycle barrier

A release must never proceed with an unresolved PR in the recorded batch. Every
batch PR must be merged into protected main or closed without merge with an
owner rationale posted **before** closure and bound to its exact head. A policy
blocker is not completion and never authorizes bypassing merge protection or
closing an otherwise valid contribution merely to unlock publication.

Use `npm run maintenance:cycle -- close --state-dir /absolute/private/state --prs 123 --expected-head FULL_40_CHARACTER_SHA --reason 'Substantive reason, including the replacement PR when applicable'`.
This posts the required comment before closing; uncertain writes stop without a
retry. Plain undocumented closure does not satisfy verification. Merged PRs use
the existing protected merge path.

Run `maintenance:cycle verify` successfully on exact current main before
`npm run release:prepare -- X.Y.Z --state-dir /absolute/private/state`.
Preparation fails before branch creation or version changes without completed
cycle evidence. The release PR carries `data/release-cycle.json`; publication
and any explicitly requested npm workflow independently re-read live PR states, closure comments,
protected-main ancestry and successful CI/CodeQL for the verified source commit.
Reopened PRs, absent proof or failed checks block publication. Reverify if main
moves before preparation. Never shrink the recorded scope to hide blockers.

For a genuinely release-only task with no source PR batch, explicitly start a
cycle with `--prs none` and verify it; no implicit no-cycle bypass is supported.
The original batch inventory must include every PR in the authorized scope.

## Contributor readiness

Follow [contribution intake](references/contribution-intake.md) for author evidence, initial corrections and restricted bundles. Reuse the existing contributor preflight and Actions summaries; they do not authorize approval or merge. Request substantive author-actionable repairs before semantic review, distinguish actual task tests from structural/source/protocol checks, and retain exact-head review. Measure real external PR outcomes before claiming lower maintenance cost.

When checking PR evidence, parse template comments without concatenating visible fragments; an unfinished comment is not author evidence. Keep this parser separate from escaping untrusted report output.

Mandatory admission for canonical skill-tree PRs is enforced by protected-base pr-policy and by the current-body merge check. Require the three filled evidence sections, accept brief scoped results and explained unrun tests, and return author-actionable corrections. Do not waive this with an owner attestation or cached semantic receipt. Description/draft drift stops the merge attempt; drafts remain available for feedback. New external imports must retain license provenance and a root LICENSE, without forcing unrelated legacy cleanup. Follow the admission details in the bundled contribution intake guide.

Use `maintenance:doctor` before triage and `maintenance:cycle next` between stages. Continue independent authorized work, complete repairs before full validation, align only the next merge, and include release notes in the final planned source PR. Follow the maintenance contract for authenticated candidate promotion, cached release web checks and the default GitHub/site verification target.


Use bounded `maintenance:cycle run` to execute already-authorized deterministic
continuations through the sole merge authority. Actual exact-head review remains
required. Explicit `--allow-align true` permits one observed-head update per PR;
never retry uncertain writes or invent review. Read the contract for separate
metadata admission, early PR readiness, runtime-first candidate scheduling and
bounded durable installation. Preserve every check and measure the actual cycle.

For fork CI awaiting approval, the coordinator delegates to the same protected
merge gate before waiting for checks; it never approves runs directly. See the
cycle reference for exact-head scheduling and failure boundaries.

For measured CI optimization, run the scoped `maintenance:quick-check` before
pushing and retain complete protected preflight afterward. Follow the component
reference for bounded cache persistence, per-command timing and preview runtime
scheduling. SkillSpector must select evidence by upstream CI run provenance before
check name; metadata checks cannot substitute for scanner evidence. Keep private
benchmark timings distinct from actual whole-cycle savings. No paid service,
quota increase, privileged fork trigger or reduced test coverage is authorized.

For reviewed upstream source repins, bind the complete immutable skill tree in the protected source-exception ledger; changing any bundled byte invalidates it. Review CDN script integrity in bundled HTML fixtures without executing the fixture or suppressing a real finding. See the [dated maintenance report](references/2026-11-02-maintenance.md) for evidence and scope.

Follow [measured release finalization](references/release-finalization.md) after an
explicitly authorized GitHub/site publication. Use the resumable finalizer instead
of manually omitting Pages/legacy stages; preserve exact-run identity, no-drift
proof, complete hosted verification and unknown-write stops. Preparation checks
scratch capacity and verifies external PR contributor mentions before generating
version surfaces. Do not narrow cache inputs or shard additional tests without
negative invalidation and complete inventory evidence.

For precise contribution readiness, use the bundled intake guide and contributor
worked examples. Report all already-known author corrections before expensive
review. Checklist-only evidence and untouched field scaffolding do not establish
admission. Keep small fixes proportional; never require paid/live consequential
tests or treat a heuristic quality score as review authority.

Use the [cycle guide](references/maintenance-cycle.md) to correlate journal and Actions timings, draft release notes in the final planned source PR, and reconcile an uncertain dispatch against a unique run before resuming.
