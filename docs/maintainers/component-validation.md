# Component validation

Machine-readable classification is in `tools/config/maintenance-policy.json`; the [maintenance contract](maintenance-contract.md) specifies authority and full release verification.

| Profile | Work |
| --- | --- |
| editorial | Documentation consistency/references and docs security |
| catalog | Global schema, warning budget, source credits, ephemeral indexes, references, catalog integrity, docs security |
| script-tests | Only exact standalone tests in `scriptTestFiles`. Keep full prerequisites and the complete script suite. Omit web coverage/build. New test names, runners and production scripts remain full unless independently classified. |
| runtime | Catalog checks plus runtime, installer and packaging tests |
| web | Catalog checks plus web coverage/build |
| distribution | Exact prepared snapshot, schema/references/security/plugin/bundle/catalog integrity; full product validation on immutable candidate |
| full | Global checks, complete script tests and web coverage/build |

Unknown, mixed, operational skill, executable/link/mode, policy, workflow, generator or shared-dependency changes are full. A complete ordered receipt must contain every planned successful check. PR workflow required names remain unchanged; no path-filtered required workflow is introduced.

Use `npm run pr:preflight -- --base origin/main --head HEAD` from a committed source head. The helper validates a clean isolated copy. Direct `maintenance:validate` execution rejects a dirty checkout or different HEAD. Generated previews are temporary development state; tracked distribution snapshots may intentionally lag source main.

Measure whole cycles separately from individual command timings. See the maintenance contract for controls, raw timestamp evidence and manual intervention accounting.

## CI execution efficiency

The four required job names and component plans are unchanged. PR source and
metadata-fallback workflows run the exact plan's prerequisites first, including
fresh preview generation. Full plans then run the unsharded script suite and
web coverage/build in parallel on separate public `ubuntu-24.04` runners.
Web-only plans allocate just the web runner. Catalog, editorial, runtime and
prepared-distribution plans allocate neither dedicated runner.

Each selected job checks out the exact head with complete Git history and
applies a digest-verified patch of the fresh preview from the same workflow
attempt. The required `source-validation` job accepts only successful planned
jobs and skips for unplanned jobs. It verifies the complete ordered component
receipt and uploads the exact-head manifest consumed by `artifact-preview`.
If a technical rerun has missing artifacts for its current attempt, rerun all
jobs for that workflow. Canonical synchronization retains the explicit
`pr-policy` reproducibility gate.

Protected main keeps `maintenance:validate --parallel` and the existing
`main-validation-and-sync` evidence. There, only the full plan's final script
and web checks overlap on one runner, with the web check in a disposable copy
of the generated preview. The default local invocation remains sequential.

Full-history CI checkouts use `filter: blob:none`, retaining commits/trees and
fetching historical file contents on demand. Required diff, evidence, trusted-base
and Git-date checks still run; history is not truncated. The one-file artifact
verifier retains its existing sparse shallow checkout. No remote task cache,
paid service or extra runner matrix is enabled. The web result cache described
below preserves fresh finalization and every required gate. Measure
whole workflow duration separately from the recorded component execution time.

The full suite also exercises freshly generated web data. New first-party plugin
information pages have no legacy routes: the bridge excludes their exact four
paths while retaining the 188-route curated lock and rejecting unknown additions.

## Scheduling the complete script suite

The dedicated PR test job and immutable release candidate use
`AAS_TEST_COHORT_WORKERS=4` for the full unsharded `npm run test`.
Protected main and local release preparation use two workers. The same complete discovered test inventory runs exactly once.
The 26 entries in `ISOLATED_COHORT` in `tools/scripts/tests/run-test-suite.js`
read shared repository inputs and keep writes within private temporary fixtures.
The list covers the packed runtime, package contents, CLI and MCP checks, plus
reviewed catalog, installer, Git, workflow and documentation checks. All other
groups wait for the cohort to finish and run sequentially in discovery order.
New groups start in that sequential remainder until reviewed for isolation.

The default local value is one worker. Accepted values are 1, 2, 3 and 4.
Concurrent scheduling requires an unsharded run. On a failed, missing, signalled
or rejected child result, the scheduler stops dispatch, drains all active children
and fails before the sequential remainder. A successful summary includes the
complete count, null shard fields, worker count and a digest of the full sorted
test inventory. When modifying a cohort member, recheck its filesystem roots,
subprocesses, ports and caches. Return it to sequential scheduling if its
writes can escape private fixtures.
When `AAS_TEST_CANDIDATE_TARBALL` is not already supplied by a release candidate,
the suite packs one read-only, SHA-256-verified archive in a suite-owned temp
directory for the packed-runtime tests and verifies its digest before and after
execution while keeping every mutating fixture isolated.
Compare complete suites and whole CI separately. No product verification, durability
barrier or test assertion is removed, and the repository script suite is never restored from a result cache.

On arm64 macOS with Node 26.13.1 and Python 3.14.10, the original six-group
schedule took 127.52 seconds at two workers. Two interleaved runs per setting
with the expanded cohort gave median wall times of 100.20 seconds at two
workers, 90.19 seconds at three and 107.82 seconds at four. Every run used
freshly generated CI preview data and reported the same 243-group manifest with
null shard fields. Three workers were fastest on this host. Compare hosted results separately.

## Turborepo web cache

After `npm ci` and `npm run app:install`, `npm run app:ci` prepares current public assets and the sitemap, then runs the
pinned Turborepo `app:ci:test` and `app:ci:compile` tasks. The former runs the
complete web coverage suite with unchanged thresholds; the latter runs both
TypeScript projects and Vite. These two successful results may be reused
independently. The repository script suite, prerequisites, admission, review and
protected merge evidence still execute normally. The immutable release candidate and local preparation also use this verified web cache; current-commit finalization remains fresh. The release candidate runs the site independently of the runtime producer and tests the verified runtime archive on a dedicated runner. Local preparation overlaps the script suite and an isolated web copy. Both checks must pass before publication.

Explicit inputs include ignored generated public files, app sources/configuration,
web lockfile, external docs/data/indexes and shared tooling. Compile excludes test
sources; test-only edits still invalidate coverage. Root package/lock/configuration
are global inputs. Vite/SEO environment, Node/npm, OS/architecture and timezone are
fingerprinted. Cached source/main jobs pin the same exact Node patch (24.22.1),
so a runner's older preinstalled patch cannot silently split the cache. The
userland fingerprint includes Node/npm, platform/architecture, libc, ICU, locale
and timezone; kernel release and cloud-provider identity are excluded because
these browser tasks do not depend on them. Node/ABI/locale changes still invalidate
reuse. Actions cache keys and restore prefixes include the toolchain-context digest,
so incompatible machine contexts get separate immutable archives. Receipts expose
that non-secret identity plus global/input/environment digests to diagnose misses.
Do not add an external source or environment dependency without
updating this boundary and its invalidation checks.

The cached bundle reads documentation provenance from the page, rather than
embedding the compiling commit in JavaScript. Each invocation deletes old output,
restores or rebuilds complete artifacts, verifies file inventories and hashes,
then freshly injects current Git metadata, prerenders every route and runs docs,
discovery and exact-current-commit runtime/guide provenance verification. Missing,
extra, altered or symlinked outputs and stale guide metadata fail closed. There
is no fallback that accepts an incomplete cache hit. Source dates remain Git-derived.
Development and ordinary `app:build` also supply runtime metadata; unit tests use
an explicit fixed metadata fixture while build verification checks actual history.

Only local Turbo caching is enabled; inherited `TURBO_*` settings are stripped and
telemetry is disabled. CI stores the local directory through pinned `actions/cache`
inside the existing 10 GB repository quota, with automatic eviction. No quota
increase, Vercel CI, remote-cache credentials or paid service is activated. GitHub
branch scoping prevents a pull-request cache from becoming a default-branch cache;
never promote fork caches into trusted main storage. Artifact hashes detect
corruption, not malicious content with a matching rewritten manifest. Review and
GitHub's trusted cache boundary remain necessary.

A shared absolute `AAS_WEB_CACHE_DIR` keeps the cache available to the isolated web
clone. Local runs default to `.turbo/cache`; optional `AAS_WEB_CI_RECEIPT` records
per-task HIT/MISS/hash, current head and elapsed timings. CI uploads that receipt
beside the component receipt when the web plan runs. A hit reuses passing coverage;
it does not mean those tests executed again. Measure cold, warm, cross-commit and
whole hosted workflows separately; the fresh script suite may remain critical.


### Further critical-path reductions

PR metadata events use the separate `pr-metadata.yml` policy/evidence workflow;
source events retain all technical checks. Their policy/evidence job definitions
are regression-checked for equivalence. Missing/skipped technical checks get
first execution through identical jobs; existing runs are observed, not cancelled,
and genuine failures are not automatically retried. Skipped fallback jobs never
reuse required check names. Base retargeting requires fresh source
validation. The tag candidate's runtime producer feeds the installation matrix and complete
script suite, while the independent site job verifies its own exact-tag provenance.
Publication requires the full manifest and successful whole workflow.

Local release validation defaults to the existing two-worker complete test cohort.
Runtime staging limits durable file writes to four, draining failures before
cleanup. Web cache documentation dependencies are `docs/users/**`,
`docs/examples/workflows/mcp-contract/**` and
`docs/contributors/content-aliases.json`; conservative data/library inputs and
fresh metadata/prerender verification are retained. New external imports must
be added to task inputs before they can be cached.

### November 2026 measured CI follow-up

The 150-run audit found short runner queues (median two seconds), while the full
script suite exceeded the parallel web branch in all 18 successful full receipts.
Optimize the actual critical path; task HIT rates and runner-seconds are not
whole-cycle savings. See [the implementation notes](ci-audit-improvements.md).

The November measurement rejected a seven-group schedule. The current allowlist
and worker cap are documented in [Scheduling the complete script suite](#scheduling-the-complete-script-suite).
Compare complete runs on the same host and benchmark hosted changes separately.

Component receipts include each sequential subcommand's arguments, elapsed time
and exit code, including the first failure. Preview generation remains fresh and
ordered. `registry:preview` analyzes compatibility once, passes that in-memory
report to the index and bundle generators, and discards it after the invocation.
Standalone generators and check modes still analyze independently. No on-disk
analysis cache or cross-input reuse is introduced; verify full output equivalence.

Source/main and metadata-fallback CI restore branch-scoped Turbo storage, then
save only after successful web evidence contains a MISS. Opt-in CI compaction
keeps the current task hashes plus the most recent entries, at most 16 opaque
hash groups. It rejects symlink entries and never extracts archives or promotes
PR caches into main. Unknown unrelated files are left alone. Final output hash
verification and current-commit finalization remain mandatory. This limits each
new archive; it does not delete older GitHub archives or increase their quota.

The Node 22 preview packs once and allows Linux/Windows installation checks to
start before the independent Core-contract job finishes. The aggregate requires
both platform receipts, Workbench and the Core-contract job. Complete Core tests
still run against the same source revision and freshly generated catalog. These
checks are distinct from cached Node 24 web validation.

Before pushing a committed maintainer topic, run
`npm run maintenance:quick-check -- --base origin/main --head HEAD`.
It runs targeted README, landing/navigation or workflow regressions based on the
diff and reports the first failure. It does not install dependencies, call paid
services, or replace preflight, required CI or exact-head review. A checkout may
opt into `.githooks/pre-push` with `git config core.hooksPath .githooks`; never
replace an existing hook configuration without reconciling it. The hook checks
each pushed non-deleted ref against its known remote head (or origin/main for a
new branch), refuses a different checkout head or dirty source, and fails closed
when a base or dependency is missing. Fetch missing remote bases explicitly.
