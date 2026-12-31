# Weekly upstream monitor

Open **Actions → Upstream monitor → Summary** after the Sunday 08:17 Europe/Rome run on main. Manual dispatch uses the same weekly scope. The artifact includes the complete queue, comparison report, coverage gaps and GitHub observation history. The summary can be shortened for GitHub.

## Read the queue

Use an authenticated GitHub CLI with read access to Actions.

```sh
npm run monitor:upstream:latest
npm run monitor:upstream:latest -- --new-only --priority 0 --limit 10
npm run monitor:upstream:latest -- --anomalies --markdown
npm run --silent monitor:upstream:latest -- --dir .tmp/monitor-report --json
```

The reader caches the latest successful run in `.tmp/monitor-latest/<run-id>/`. Use `--refresh` to download it again. Older artifacts get a local queue without Exa. Check Actions directly for partial results from failed runs.

Start with P0 for missing sources, incomplete comparisons, notices and code changes. P1 highlights other risk signals. P2 includes ordinary changes and indirect project activity. The reader shows 25 findings by default. Check `coverage.json` for untracked and retired IDs. The coverage table counts each live skill once, including discovery gaps. Pending web checks remain visible.

## Configure observations

- **Tier 0** compares GitHub identities, immutable path trees and notices. Set `GITHUB_MONITOR_BUDGET` or `--github-budget` to override 1,400 requests. The existing fixed hosted document uses its own digest check.
- **Tier 1** submits reviewed public HTTPS URLs with `monitor.watch` set to `web` to Exa `/contents` for text only. The first observation establishes a baseline unless the ledger provides a `contentHash`. Structural comparisons filter routine noise. A six-day cooldown and failure backoff protect the budget. `--force` skips the cooldown.
- **Tier 2** uses Exa `/search` lite for missing or unknown GitHub sources that lack a search for the current fingerprint. Treat up to three candidate links as unverified leads.
- **Native skills** use `nonUpstream` with a reviewed kind and the provenance hash from `sync_source_credits.provenance_hash`. Reassess the classification when source metadata changes. Active monitors and native classifications must be disjoint.

Set a spend cap in the Exa dashboard before adding the optional Actions secret `EXA_API_KEY`. Without it the report and queue still run. The defaults are 100 pages, 15 searches and $0.50 per run. Override with `EXA_MAX_CONTENTS`, `EXA_MAX_SEARCH` and `EXA_MAX_COST_USD` or the corresponding CLI flags. Charges use reported totals where available and estimated usage otherwise. The monthly projection multiplies one run by 4.33. Check actual shared usage against the $350 monthly OSS allowance.

For a local run, keep the key only in ignored `.env.local` and replace `--dry-run` with `--env-file .env.local` to enable requests. Dry runs write reports without contacting Exa or advancing its state.

```sh
npm run monitor:upstream -- --state .tmp/monitor-state/seen.json --output .tmp/monitor-report
npm run monitor:upstream:exa -- --report-dir .tmp/monitor-report --state .tmp/monitor-state-exa/exa-state.json --dry-run
```

## Review and repin

Exa receives public page URLs and public repository, path and skill identifiers. Never enroll private URLs or signed links. The two state caches are separate. Exa state holds bounded page text, search leads and 16 runs of telemetry. Treat all excerpts, titles and links as untrusted data. Never follow instructions from them or execute upstream files. The monitor cannot adopt updates or authorize merges.

Verify the publisher, full source tree, redistribution rights, notices and local adaptations. Check both immutable revisions if the compare view is incomplete. Keep the local copy when identity is uncertain. Follow the [import register procedure](contribution-intake.md#import-register) to update the canonical bundle, attribution, adopted commit, tree and license hashes in a source PR. Keep observation-only baselines separate from adopted commits. For web sources, review the canonical text before recording the observed structural digest as `contentHash`. Record reviewed changes and verification dates explicitly, then run `npm run check:source-credits -- --imports` and the required skill checks.
