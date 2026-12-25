# Measured release finalization

Complete actual bundle reviews and repairs while independent checks run. Use the existing dossier, exact-head receipts and bounded source coordinator; do not bulk-align branches or invent review. Strict protection, all four checks, the complete script suite and full Linux/Windows candidate remain mandatory.

Rehearsal and preparation require at least 3 GiB free in the temporary filesystem before expensive work. This is a conservative floor, not a peak-space guarantee. The package-content test owns a unique npm cache and removes it at process exit. Never delete other runs, global caches or active checkouts. Hard process termination may leave scratch files requiring ownership/process inspection.

Before preparation, every external merged PR since the previous tag must have a verified `@login` and exact PR URL in the release section. The admission reads GitHub PR authors rather than guessing from project names. Bots and the repository owner are excluded; source notices and upstream licenses remain mandatory. Prepare notes early so missing credits fail before version generation.

After the authorized GitHub Release has passed the protected release flow, run the finalizer:

```sh
mkdir -m 700 /absolute/private/finalization
npm run release:finalize -- X.Y.Z /absolute/private/finalization
```

This command requires an already published release; it never publishes npm, creates a release/tag, supplies review, merges source PRs or updates local MCP hosts.

It dispatches release-only Pages, two protected legacy sync passes, and `release-final-verification.yml` on main. The first legacy pass requests `live_mode=all` for an exhaustive live audit even if the deployment is unchanged. The second requests `live_mode=auto` and must establish no drift, with byte-for-byte verification of the managed files and live manifest plus a live redirect spot-check on a verified unchanged deployment. The hosted `release:verify` independently performs a full live audit.

The existing legacy workflow alone owns its protected automation PR. Every run is bound to its observed ref SHA and a unique newly dispatched workflow run. An ambiguous dispatch remains blocked for reconciliation, never automatically repeated. Failed checks require diagnosis. Successful saved stages are re-read before reuse; concurrent writers are refused. The original journal start survives resume and each stage includes start/end timestamps, exact SHA and run ID. Keep source cycle, local preparation and finalization journals together; do not sum parallel stage savings.

The final workflow runs the full GitHub/site release verifier, including candidate integrity, ancestry, exact release CI/CodeQL/Pages, catalog SEO, all redirect pairs and exact Google/Bing webmaster bytes. Its JSON is retained for seven days. Consume it only from a successful exact workflow/run/head; a downloaded JSON alone is not merge or publication authority. The default `github-site` target marks npm and registry-backed local hosts as `not-requested`. All stages must pass before `releaseComplete` and `publicSurfaceAligned` become true. Legacy registry verification is only for previously published versions. Standard public-repository GitHub runners only; no paid cache, larger runner, quota change or organization needed.

Live audits default to at most three complete attempts, with bounded backoff for 429/502/503/504 or transport timeouts. Active workers drain before retry. Markup, manifest, webmaster and ordinary 404 failures never retry as a success. Every successful attempt checks all selected URLs; final verification always selects all. `AAS_LEGACY_CONCURRENCY=1..64` configures final-verifier transport parallelism without changing coverage. All attempts remain in the receipt or emitted failure diagnostics.

## Catalog and search visibility

The existing release commands own these updates. No separate deployment or indexing job is needed.

1. Preparation refreshes release metadata, the README, source credits, pinned instructions and the tracked web snapshot. The Vercel build runs `npm run sync:metadata -- --web-only` after rebuilding its index in a disposable checkout. A site patch may have more skills than the latest tag. Keep the two counts separate. Shallow production builds can recover page dates only from an exact, clean, sealed release with matching routes.
2. The web build generates the API, directory, Research data, Markdown reader, sitemap and IndexNow fingerprints. A change to the Core notice revision requires reviewing the hosted privacy summary. Never advance the notice date to satisfy a test without checking the actual service.
3. During finalization, inspect the Pages summary for changed URLs and IndexNow response codes. Missing or uncertain receipts require checking Bing before another submission. The summary lists up to ten changed editorial pages for optional Search Console inspection. Submission carries no guarantee of indexing. Avoid duplicate requests.
4. The hosted verifier compares the canonical site with the tested archive, including route fingerprints, crawler files, API, Research and a sample of live pages including Core privacy. It verifies independent catalog revisions against their own descriptor. A release preceding the introduction of IndexNow retains its original checks.
5. After successful public verification the local finalizer checks GitHub About using the verified tag's index. Only the current stable release may update the count. The rest of the managed description must match `tools/config/github-about.json` exactly. Report `githubAbout.status`, `homepageMatches` and `topicsMatch` when present. Preserve custom copy. Homepage and topics remain manual settings. A write requires the local maintainer's existing repository permissions. Hosted CI has no metadata write step.

If the journal reports an uncertain About update, read the current repository description and the latest stable release before resuming. The same journal accepts an already applied update without resending it. If the count is still wrong, reconcile the original write first. Do not retry with a fresh journal to bypass that check.

Keep historical Research checkpoints and analytics exports dated. New Bing AI Performance exports, Search Console requests, directory changes and editorial posts stay outside the release. Never infer traffic or citations from an indexing receipt.

### Search titles and links

The web build runs `verify-discovery.js` before writing the IndexNow manifest. It checks every sitemap page for one nonempty, unique title, including individual skills. The comparison decodes HTML entities, normalizes Unicode and ignores case and repeated whitespace. For the catalog, guides and information pages it also checks the initial title and social titles against the metadata shared with React. Keep navigation labels short and edit search labels in `apps/web-app/src/utils/pageMetadata.js`. A collision report names both paths. Preserve their URLs and distinguish the tasks they serve. Rebuild and rerun the affected page tests after changes.

The existing hosted verifier checks the actual HTML fingerprints of the catalog, Core, the guide index, the Core setup guide, Changelog and Contribute alongside the discovery pages. Report any mismatch with its route. A manifest match cannot prove that a browser rendered the right title or that a search engine used it. For changes to page metadata, check the affected routes in a browser after the app loads.

When citing catalog counts, link to [Research and its method](https://aaskills.tech/research/#methods). When a release changes how users choose or install skills, link the relevant example or comparison in the release notes. Keep editorial links relevant to the change. Never automate outreach, request access to a third party or publish analytics data as part of this check.

## Performance decisions

The measured candidate took seven minutes; runtime handoff already overlaps full suite/site and Linux/Windows installs. Preserve that dependency graph. The candidate's two Turbo misses were valid after catalog/site/version changes. Do not remove real inputs to manufacture hits. Existing two-worker isolated cohort remains the safe default: broader sharding or narrower dependency keys require measured complete inventory, negative invalidation tests and independent context/output-integrity proof before adoption. Do not claim these speculative changes as implemented speedups.

Review, repairs, preflight, queue, compute and dispatch gaps must be reported separately. Existing source journals do not measure every activity outside coordinator commands; that time cannot be labelled idle. First measure the new real full cycle before promising a percentage saving.

Record work outside the coordinator with `npm run maintenance:activity -- /absolute/private/state start review` and the matching `end review` (also repair, preflight, queue and dispatch). Pairing and the private-store writer lock reject overlapping or orphan transitions; this records observations, never review approval.

The bounded driver refuses further alignments while any prepared selected merge awaits checks/review. Independent intake stays available; merge authority and its exact-head checks are unchanged. This prevents aligning a batch ahead of sequential strict-base merges.

Successful final live proof can be resumed for at most 15 minutes. An expired or invalid timestamp stops, requiring a fresh private finalization state and complete live audit; an old green workflow never establishes current public health. Resume preserves original stage completion times.
