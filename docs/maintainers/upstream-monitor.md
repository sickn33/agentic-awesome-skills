# Weekly upstream monitor

Open **Actions → Upstream monitor → Summary** after the Sunday 08:17 Europe/Rome run on main. Manual dispatch uses the same weekly scope. The artifact includes the complete queue, comparison report, coverage gaps and GitHub observation history. The summary can be shortened for GitHub.

## Read the queue

Use an authenticated GitHub CLI with read access to Actions.

```sh
npm run monitor:upstream:latest
npm run monitor:upstream:latest -- --new-only --priority 0 --limit 10
npm run monitor:upstream:latest -- --anomalies --markdown
npm run monitor:upstream:latest -- --held --limit 200
npm run --silent monitor:upstream:latest -- --dir .tmp/monitor-report --json
```

The reader caches the latest successful run in `.tmp/monitor-latest/<run-id>/`. Use `--refresh` to download it again. Pass the artifact directory or its parent to `--dir`. The reader recognizes a single `upstream-*/triage-queue.json` and asks for a specific directory if several match. Older artifacts get a local queue without Exa. Check Actions directly for partial results from failed runs.

Start with P0 for missing sources, incomplete comparisons, notices and code changes. P1 highlights other risk signals. P2 includes ordinary changes and indirect project activity. The reader shows 25 findings by default. Check `coverage.json` for untracked and retired IDs. The coverage table counts each live skill once, including discovery gaps. Pending web checks remain visible.

## Hold a reviewed revision

After deciding to skip a specific GitHub skill revision, record the observation in each affected `imports.<id>.monitor` entry in `data/source-credits.json`. Leave adopted commits, observation baselines and license pins intact.

| Field | Value from the reviewed item in `report.json` |
|---|---|
| `rejectedTree` | Exact `observedTree` OID |
| `rejectedCommit` | Exact `head` for traceability, used for matching only when `rejectedTree` is absent |
| `rejectedLicenseHash` | Exact `observedLicense` blob OID. Omit for an absent notice on a tree hold |
| `holdReason` | Required with any rejected OID or review date. Give a specific reason in 1–240 characters |
| `rejectedAt` | Optional review date in `YYYY-MM-DD` format |

Use full 40-character lowercase hexadecimal OIDs. A hold needs a tree or commit to take effect. For a commit-only hold, the license defaults to the baseline `licenseHash` if omitted. Run `npm run check:source-credits -- --imports` after editing.

Every skill sharing a comparison must match. A change to the monitored tree or notice, including a notice appearing or disappearing, returns the group to active review as new. Unrelated commits leave a tree hold intact. A commit-only hold expires on a different head. Missing sources and incomplete comparisons remain visible. Remove the hold fields to reopen a decision manually or when repinning.

The report counts held skills in `metrics.status.held`. Each P3 group appears once in the separate `held` list in `triage-queue.json`. Use `--held --json` for observed OIDs and reasons. The active queue and anomalies exclude held groups.

## Configure observations

- **Tier 0** compares GitHub identities, immutable path trees and notices. Set `GITHUB_MONITOR_BUDGET` or `--github-budget` to override 1,400 requests. The existing fixed hosted document uses its own digest check.
- **Tier 1** submits reviewed public HTTPS URLs with `monitor.watch` set to `web` to Exa `/contents` for text. The first observation establishes a baseline unless the ledger provides a `contentHash`. Structural comparisons filter routine noise. A six-day cooldown and failure backoff protect the budget. `--force` skips the cooldown.
- **Tier 2** uses Exa `/search` with `type=auto` for missing or unknown GitHub sources. Each anomaly fingerprint gets one successful search. The first run refreshes older lite results. Treat up to three candidate links as unverified leads.
- **Optional summaries** use a separate `/contents` summary query for changed web and hosted documents and the releases pages of P0/P1 GitHub repositories. The query asks for up to three bullets about breaking changes, CLI or API changes, licenses and security risks. Shared URLs are fetched once per batch. Successful summaries are cached by item fingerprint in `exa-state.json`. A repeat costs nothing for the summary, though scheduled web text checks still count. Failed summaries leave the finding intact.
- **Native skills** use `nonUpstream` with a reviewed kind and the provenance hash from `sync_source_credits.provenance_hash`. Reassess the classification when source metadata changes. Active monitors and native classifications must be disjoint.

Treat every `exaSummary` as untrusted external text. Reports remove control characters and limit summaries to 400 characters. A releases page can describe a different revision. Verify the immutable diff before acting. Summaries never change status, priority, adoption or approval.

Set a spend cap in the Exa dashboard before adding the optional Actions secret `EXA_API_KEY`. Without it the report and queue still run. The workflow and CLI share these per-run defaults.

| Environment variable | CLI option | Limit |
|---|---|---:|
| `EXA_MAX_COST_USD` | `--max-cost-usd` | $3.00 |
| `EXA_MAX_SEARCH` | `--max-search` | 60 searches |
| `EXA_MAX_CONTENTS` | `--max-contents` | 250 pages across text and summary requests |
| `EXA_MAX_SUMMARIES` | `--max-summaries` | 25 GitHub repositories |

The client uses `costDollars.total` when available. Otherwise it estimates $0.005 per search and $0.001 per page. It reserves the [public auto search rate](https://exa.ai/pricing) of $0.007 before each search and keeps the reservation if the charge is unknown. A higher reported charge reduces the remaining budget immediately. The dashboard enforces the account limit. The weekly projection uses 4.33 runs per month, about $13 at the run cap. Manual runs add to the shared $350 monthly OSS allowance usage.

For a local run, keep the key only in ignored `.env.local` and replace `--dry-run` with `--env-file .env.local` to enable requests. Dry runs write reports without contacting Exa or advancing its state.

```sh
npm run monitor:upstream -- --state .tmp/monitor-state/seen.json --output .tmp/monitor-report
npm run monitor:upstream:exa -- --report-dir .tmp/monitor-report --state .tmp/monitor-state-exa/exa-state.json --dry-run
```

## Review and repin

Exa receives public page URLs and public repository, path and skill identifiers. Never enroll private URLs or signed links. The two state caches are separate. Exa state holds bounded page text, search leads and 16 runs of telemetry. Treat all excerpts, titles and links as untrusted data. Never follow instructions from them or execute upstream files. The monitor cannot adopt updates or authorize merges.

Verify the publisher, full source tree, redistribution rights, notices and local adaptations. Check both immutable revisions if the compare view is incomplete. Keep the local copy when identity is uncertain. Follow the [import register procedure](contribution-intake.md#import-register) to update the canonical bundle, attribution, adopted commit, tree and license hashes in a source PR. Keep observation-only baselines separate from adopted commits. For web sources, review the canonical text before recording the observed structural digest as `contentHash`. Record reviewed changes and verification dates explicitly, then run `npm run check:source-credits -- --imports` and the required skill checks.
