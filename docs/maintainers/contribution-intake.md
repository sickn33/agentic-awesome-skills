# Contribution intake and author feedback

The canonical contributor path is [CONTRIBUTING.md](../../CONTRIBUTING.md). Its one skill template and one PR template cover additions, corrections and upstream updates. Issue forms collect affected paths, versions and reproduction; proposals ask for existing coverage, source/license, affiliation and operational requirements. Small corrections do not need an issue.

## Readiness and authority

`npm run pr:preflight -- --contributor --base upstream/main --head HEAD` requires an explicit fetched upstream base and a committed clean head. It previews the existing ordinary fork policy, rejects generated edits and evaluates complete changed skill trees with the same `changed_skill_evidence.py` used in CI. It then runs the component plan through the existing isolated validation helper. Failed intake stops before candidate check execution; failed changed-skill evidence is reported before component checks. `--no-run` is classification only. JSON names every executed check; never describe unexecuted checks as passing.

This is a local readiness preview, not workflow approval or merge authority. Without an actual PR identity it deliberately cannot consume reviewed-fork exceptions. When inspecting an existing fork PR, pass its real event via `--event-path`; current trusted intake and `merge:batch` independently recheck policy and exact-head review. Ordinary same-repository maintainer tooling uses the existing preflight mode. Do not broaden script allowlists to make the local preview pass.

Actions intake and the existing PR decision summary display **Contribution readiness**: corrections with actions, evidence to provide and remaining maintainer review. The latter summary combines intake with changed-skill evidence. Reports are advisory and sanitize untrusted paths/reasons; no bot comments, new privileged execution or new required check names are introduced. Failure details remain in the original check log and evidence artifact. A fork rejected at intake may not have downstream evidence: report that boundary rather than implying a complete review. Third-party deployment authorization and exhausted reviewer quotas are distinct from content defects.

Use the [static catalog review](catalog-quality.md) for Core availability, distribution parity and example diagnostics. Confirm each finding against the guide before requesting changes.

## Author corrections and semantic review

In ordinary review, contributors correct submission defects and complete their evidence. Identify the file, finding and next action for metadata errors, missing references or examples, incomplete notices, generated files and inaccurate test claims. For an authorized maintenance sweep, use the procedure below.

## Authorized maintenance sweeps

During an authorized maintenance sweep, repair verifiable defects yourself. Do not request author edits or wait for replies to earlier requests. This applies when the maintainer has authorized integration, including a sweep through release. Read-only triage grants no write authority.

1. Check the original PR and full head SHA. Leave drafts untouched, even with missing evidence. Do not prepare replacements for drafts. Continue independent work until the original is ready for review. Assess the contribution on its merits, review the entire affected bundle and reproduce the defect. Distinguish an old request for edits from a real blocker. Make bounded corrections on a branch you control within the authorized scope.
2. If the original cannot pass admission, prepare a maintainer replacement PR for eligible work. Link the original PR and reviewed SHA, explain the repair, preserve authorship, coauthors, licenses and notices, and provide your own evidence. For example, if the original lacks validation evidence, run the applicable checks and report what you actually tested on the replacement. Keep any untested boundaries explicit.
3. Review the replacement at its own exact head. Apply the same evidence checks, restricted bundle rules and protected merge process. Verify the merged result before resolving the original through the cycle with a substantive reason bound to its unchanged head. Follow the consolidated closure procedure for a consolidated batch.
4. If permission, provenance or facts only the author can supply remain missing, record the specific blocker and continue independent work. Decline unsuitable proposals only on their merits and within scope. Never invent evidence, bypass a gate or close a valid PR to unblock a release.

## Evidence for both paths

Read all three evidence sections: Change evidence, Validation evidence, and Source and operational boundaries. The summary flags empty or placeholder sections when the PR body is available; presence is not proof that the claims are true. Parse template comments as bounded text spans, preserve separators between visible fragments and ignore an unfinished comment through the end; output escaping remains a separate boundary. For canonical skill changes these three sections are now mandatory in `pr-policy` and independently in trusted `merge:batch`, including existing open PRs when evaluated under current protected main. Do not manufacture tests, rewrite contributor bodies, or close/reopen PRs to refresh a template. Short evidence and explained unrun tests are accepted. Non-skill documentation edits do not require these sections.

For a new skill, assess its gap against named existing skills. For a correction, verify before/after behavior. For upstream synchronization, inspect the full pinned revision, retained adaptations, source identity and redistribution notices. Distinguish structure, source inspection, protocol discovery and an agent completing the intended task. Accept a truthful untested boundary when a live check requires credentials, spending or consequential external actions; decide whether that limits merge readiness. Tiny wording fixes need proportionate evidence.

Complete-tree semantic review, exact-current-head maintainer attestation, required CI and strict protected merging remain mandatory. Jev is optional and advisory. A source hash or license URL cannot prove correctness or satisfy all upstream license obligations.

## Restricted bundles

Scripts, workflows and other paths blocked by fork policy need a preliminary Discussion or concrete proposal describing every file, dependencies, side effects and license. Review the complete bundle before deciding on a protected owner-sponsored source PR. Preserve original authorship and explicitly link any replacement PR; explain the policy constraint. Sponsorship is a case-specific decision, never an automatic exception, a generalized allowlist, or permission to execute unreviewed contributor files. Do not tell contributors to hide executable content under allowed extensions.

## Measure the next cohort

For the next 20–30 external skill PRs, record immutable initial head, contribution type, whether initial evidence was complete, deterministic first-pass result, author correction rounds, maintainer repair minutes, policy-only intervention and final disposition. Record intake/main timing separately from optional release/publication. Count a protocol-only test as such. Keep raw observations privately with the maintenance cycle, without secrets or full private transcripts. Report sample size and actual observations; this change does not establish an improvement percentage yet.

## Admission enforcement

The existing required check names and strict protection stay unchanged. `pr-policy` invokes `--check-submission` from the protected-base evaluator. `pr-metadata.yml` handles `edited`, `ready_for_review` and `converted_to_draft`, so body/draft changes recheck policy and evidence without canceling source validation. Source events keep component/evidence/preview jobs behind successful intake. Retargeting a base requires a new source update. This does not add a paid review service or broaden workflow approval. The separate semantic workflow is not triggered by body edits. Content fingerprints may reuse unchanged semantic work; they never waive live admission.

The merge runner checks the live body independently of CI artifacts, local reports, checklist ticks, signed content review receipts or owner head attestations. Its immutable-attempt tuple also binds a description digest and draft state, rechecked while waiting and immediately before merge. Changed metadata returns `PR_CHANGED`; incomplete evidence returns `SUBMISSION_INCOMPLETE`; drafts return `DRAFT_PR`. Safe analysis/workflow approval may precede readiness for feedback, but merging cannot. GitHub cannot atomically bind a merge to body text; these checks are point-in-time observations under strict branch protection.

The same offline changed-skill evaluator enforces license metadata and a retained root LICENSE for newly added/copied external skills, and prevents removal of an existing notice. It does not infer redistribution permission from an absent license or certify legal suitability. Existing unrelated legacy debt is not made a prerequisite for a focused correction. Relevant content checks, actual semantic judgment, exact-head review, and component validation remain required.


## Prepare before the release window

Use the existing opened/synchronize policy and evidence results to resolve
submission, provenance and licensing defects while a PR is being prepared.
Complete source-cycle intake and actual bundle review before the release window
where possible; review changes again when bound content/context changes. The
bounded maintenance driver can consume the resulting exact-head evidence, but
cannot manufacture it. Description corrections trigger policy/evidence checks
without canceling or restarting source builds. Retargeted bases need a fresh
source update. This reduces release waiting, not the amount of review required.

## Precision without gate inflation

Use the contributor [worked examples](../contributors/pr-examples.md). Reject untouched standalone field placeholders and checklist-only evidence with the existing admission gate; do not infer test truth or require a live paid task. Local option typos/missing values must fail, never silently select a weaker mode. On early admission failure, print all already-known readiness findings (including generated-path and fork-policy defects) without executing candidate content. Later offline evidence can still reveal additional issues; do not claim this is exhaustive.

Record defects with path, reason and remediation for the applicable review path. Separate them from exact-head semantic review and restricted maintainer sponsorship; do not repair an entire mixed proposal merely to clear a release. New skills need a concrete distinction and example; focused corrections can use brief source inspection and explained unrun tests. Do not make a maximum skill count or a heuristic similarity/quality score a merge authority.

## Import register

For maintainer imports and repins, run `npm run sync:source-credits -- --imports` in a full checkout and review the diff in `data/source-credits.json`. Check with `npm run check:source-credits -- --imports`. The normal README sync leaves this editorial register alone. Contributors can still submit accurate frontmatter without editing the ledger.

Each key in `imports` is a canonical skill path under `skills/`. Group by `source` to see affected skills. A source may be a declared reference rather than a copied bundle. Self-authored skills, generic community labels and credit-only links do not establish an import. Historical rows survive removal. Confirm any reused ID before editing it.

- `addedOn` and `aasCommit` identify the latest addition of this path on the first-parent history of HEAD. Renames can reset this date. Run after landing to fill missing dates on new paths. Use protected main history for the backfill.
- `upstreamCommit` is the documented source revision. Prefer a full upstream_commit or an immutable source URL. A license URL alone cannot establish the skill revision. `license` records the declared license. Keep applicable notices in the bundle.
- Record material AAS adaptations in `changes` and date the last documented upstream review in `lastVerified` (YYYY-MM-DD). Leave unknown values null. A sync never certifies a review. When provenance changes, check the source tree, update the row explicitly and clear superseded review notes and dates. Git retains prior versions.

Use a separate report only when the details warrant one, for example custom license terms or substantial bundled changes.

### Read-only upstream monitoring

During intake, enroll recoverable sources explicitly in the same `imports` row. Check the public repository ID, default branch, document, directory tree and nearest notice. Keep the credited source unchanged. Record a verified redirect in `canonicalRepo`. For a verified directory move, retain the original path and add `followPath` for current comparisons. Use `.` for a repository root and `entry` for a YAML skill. A missing baseline notice has a null hash. The monitor can detect a new file at the selected notice path but cannot establish licensing terms.

- For an adopted revision, record the tree and notice OIDs at `upstreamCommit`. Without a retrievable import revision, use `monitor.observedFrom` for the first immutable observation. Never promote a snapshot to an import pin, adaptation review or verification date. An unchanged observation says nothing about local edits or earlier drift.
- For historical or self-published sources without import metadata, inspect the addition commit, explicit credits, publisher links and distinctive content. A name match alone is insufficient. Record the evidence category and bind the original metadata with `provenance_hash` in the credit sync script. Recheck any changed provenance before refreshing that hash.
- Use `watch: repository` or `watch: project` for indirect activity when the exact skill cannot be located. Preserve a documented former path and commit to detect reappearance. Use `availability` for inaccessible repositories. A returning name requires an identity review. No automatic remapping occurs.
- Hosted monitoring accepts only a reviewed, fixed public Markdown endpoint in the script. It compares SHA-256 digests without credentials, redirects or execution. Leave generic websites, locked downloads and ambiguous copies unenrolled.

One scan covers all enrolled sources every Sunday at 08:17 Europe/Rome, including daylight saving time. All entries use `trackingMode: weekly`. Manual runs on main use the same scope and history. To run locally with Python 3.10+ and an authenticated GitHub CLI, use:

```sh
npm run monitor:upstream -- --scope weekly --state .tmp/upstream/weekly.json --output .tmp/upstream/weekly
```

The job summary groups findings by repository. The JSON report maps each source to affected AAS skills, local adaptations, observed and adopted revisions, file changes and flags. The coverage.json artifact lists unenrolled and retired IDs against the tracked catalog. Check those gaps at intake. GitHub queries batch repository identities, immutable trees and notices. Only changed skill trees need detailed REST comparisons. The run allows 850 total requests including optional text reads in batches of up to 16 blobs. Incomplete comparisons stay visible even when details are unavailable. Compare the pinned trees directly when a provider's comparison UI truncates the file list. No upstream instruction or script is executed. Keyword flags cover selected changed skill document lines only. Always inspect the entire bundle before adopting a change.

The optional local state tracks observations independently from adoption. To suppress a routine repeat in the new-findings count, copy a reviewed report item's exact key and fingerprint into the state's `dismissed` map. Priority findings stay visible. A new tree or notice invalidates the dismissal. The Actions cache only deduplicates observations and can expire. An empty cache repeats findings without losing the comparison baseline.

During the first eight weeks, inspect history.json for coverage, API calls and new findings. Track false positives, useful adoptions, review minutes and any optional AI usage separately. Review missing paths, identity drift, license and executable changes first. For incomplete trees or failed requests retain the AAS copy and investigate. Keep routine upstream work outside release cycles until explicitly selected. No automatic PR, issue, release or AI review is triggered by this job.
