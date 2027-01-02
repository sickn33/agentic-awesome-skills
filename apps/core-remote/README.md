# AAS Core hosted MCP

The dedicated AAS Core Free account hosts the public `aas-core` Worker. OpenAI calls its existing Streamable HTTP endpoint. Stable AAS catalog releases can refresh this server without changing the plugin ZIP.

GitHub release tags can move. Record and verify the full published commit before deploying or retrying a deployment. The release workflow checks the catalog digest, file payloads, and published MCP tool definitions. It rejects incompatible tool changes, downgrades, and builds above the Workers Free size and asset limits. Deployment checks the live catalog and runtime identities, the nine legacy tools, the ten product tools, stateless discovery and reads, and direct access denial for an internal asset. If a known candidate fails the live checks, the deployment restores the previous Worker version. An unknown deployment result requires inspection.

For the initial catch-up, run **AAS Core catalog deploy** from protected main with the published tag and `deploy: false`. Set `AAS_CORE_CLOUDFLARE_API_TOKEN` in GitHub Actions to a token with Workers Scripts write access restricted to the dedicated account. Run the same tag with `deploy: true` and verify the live result. Then set the repository variable `AAS_CORE_AUTO_DEPLOY` to `true` to enable production deploys for future stable releases. Turn it off to pause automated deploys.

Use only the existing dedicated Workers Free account. The workflow uses a standard runner in the public repository and needs no paid service, billing credentials, or deployment access to other sites. Application throttles and the account's platform quota both apply. Rejected requests can still count against the platform allowance.

The OpenAI domain verification response and the reviewed demo are intentionally public and remain available at their existing URLs.

### Transport and storage

The product endpoints `/mcp` and `/mcp/full` support [MCP 2026-07-28 over Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http). Send the protocol version and client capabilities in each request's `params._meta` together with the corresponding HTTP headers. The optional `server/discover` call and ordinary tools and resources run without a transport session, snapshot or cleanup alarm. Clients can cache discovery and lists for five minutes per endpoint. Use a private `selectionHandle` for operations that need a shared audit trail.

Clients using `initialize` and `notifications/initialized` keep their existing sessions on all three endpoints. The nine-tool `/mcp/v1` endpoint only supports that handshake. Both transports share the same admission limits. Session initialization and audited selection starts share a separate limit of five per IP per minute. Like `tools/list`, `server/discover` counts toward the ordinary minute and daily limits and leaves those five slots available.

The build checks the release inventory before sharing one verified content record between `get_skill`, `resources/read` and `read_skill_file` for `SKILL.md`. Only the public demo and exact, unsupported OAuth discovery paths bypass the Worker. Keep all other asset paths behind the Worker so catalog reads obey endpoint policy. The runtime digest covers the built code, both private data modules, asset names, demo bytes and Wrangler configuration.

Wrangler bundles `dist/catalog.bin` as a [data module](https://developers.cloudflare.com/workers/wrangler/bundling/). The first line holds the catalog identity, filter fields and byte lengths. The remaining bytes hold summaries, file inventories and operational cards in release order. The Worker decodes these records on demand without extra asset requests. Each endpoint uses its own set of readable IDs. A stack diff can skip reading the rows only when both digests resolve to the same catalog instance.

Literal terms are grouped in sorted blocks of up to 48 keys. The Worker locates a block by its first key and parses it on first use. Both profiles share those base positions and apply their own Unicode supplements. The caches contain release data only.

The hosted build indexes literal search tokens by catalog position after checking the original bundle fingerprints. Unicode supplements come from the metadata visible on each endpoint. The embedded catalog omits the per-skill token arrays to avoid duplicating the index. The published catalog and local search retain their original format.

Topic search reads a private `dist/topics.bin` data module. The build groups exact UTF-8 keys into 8,192 pages. Each directory entry stores a four-byte end offset and the page's 32-byte SHA-256 digest. The Worker verifies the directory against the digest bundled in its code, then checks each requested page before binary search, including for absent keys. Missing or corrupt data produces `AAS_TOPIC_INDEX_UNAVAILABLE`. No topic subrequest, remote index or cache of user terms is needed.

Page records use two bytes per posting, or four when any value in a page exceeds 65,535. For each topic the hosted search identifies candidates from the shortest posting list among its keys and the required terms. It keeps the union of those candidates and applies the same matching, access and pagination rules in release order. Wrangler's `keep_names` is disabled to avoid wrapping functions inside the search loop.

Cloudflare's [Worker size limit](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/) applies to 64 MiB **before compression**, including both modules. The build checks their combined size with the program. Verify the final `Total Upload` in the Wrangler dry run and review first-request CPU, startup time and memory as the catalog grows. The [Free request limit](https://developers.cloudflare.com/workers/platform/limits/) still applies to every Worker invocation.

## Lexical relevance on the product endpoints

For `search_skills` with `matchMode: "topic"` and `availableOnly: true`,
start with `relevanceOrder` when comparing candidates. It contains readable
IDs from the entire filtered match set, sliced by the same numeric cursor
and limit as the catalog page. Follow `nextCursor` with unchanged arguments
to continue either view. Each view visits each match once. An ID in
`relevanceOrder` can have its detailed `results` row on another page.
Read the guides before choosing. Empty pages and searches with fewer than
two matches omit this field.

An exact ID comes first, including plain ID components joined by spaces. The remaining order counts distinct matching topics,
a main topic match, distinct main query words in the literal metadata index,
an ID beginning with the first topic word followed by a hyphen, and the
metadata, heading and repeated field flags. Each contributes one per hit.
At equal scores, prefer guides whose literal metadata index contains at
least one word from the main query.
Remaining ties keep catalog order. The Worker uses in-memory indexes with
no extra tool calls, remote inference, asset reads or persistent state.

The existing `results`, navigation hints, audit trace and catalog cursors
stay in release order. Discovery-inclusive searches, `any`, `all`,
`/mcp/v1` and the local server retain their original responses.

## Codex plugin update

Codex uses the registered `/mcp` URL. Search indexes every ID in the tagged catalog. Entries outside the content-enabled set return a neutral listing. Use `availableOnly: true` to search the content-enabled set. Search rows include `availability` and the response reports `availableMatches`. Exact tool lookups of discovery-only IDs return `AAS_SKILL_UNAVAILABLE_ON_ENDPOINT`. Resources and stack composition also respect endpoint availability. Generic clients can use `/mcp/full` for the complete ten-tool service or `/mcp/v1` for the complete nine-tool service. A manually configured client using `/mcp` must change its URL to keep the complete catalog.

For a task, the calling agent infers the goal and searches for the work involved. It can compare two to six IDs in its own order. The `operationalCard.scope` field in comparison and lookup responses contains untrusted excerpts from explicit usage and exclusion sections when present. Each excerpt carries its heading and a truncation flag. Missing declarations are null. The build extracts these alongside limitations from the same verified guide. Search never reads or scores these excerpts. The agent checks the full instructions, prerequisites and constraints before recommending a skill.

On the reviewed endpoint, a search page containing discovery-only IDs
can include `repositoryFallback`. It links those public IDs to their
catalog pages, the matching GitHub release and the single-skill guide.
Unavailable lookups and partial comparisons preserve their errors and can
return the same links. The service never fetches a withheld file, executes
an installer or treats a link as a read. No link is constructed from a
caller-supplied path, an unknown ID or private selection arguments.
With `availableOnly: true`, hidden entries remain outside the page.

For a metadata comparison, pass only `ids`. To read several finalists together,
use `compare_skills` with `includeContent: true`. The hosted product endpoints
return each verified guide as `untrustedContent.text` in the supplied order.
The Worker fetches one static asset per readable ID, with up to three
downloads in flight per comparison. Each call keeps its own buffers.
The Worker mounts and verifies one record at a time in the requested order.
The selection trace records the individual lookups. A comparison uses one incoming tool call. For combined records above
48 KiB the Worker returns all readable cards and their `recordBytes` without
fetching assets. The agent can choose smaller groups or read a guide individually.
A missing or unavailable ID preserves the error and returns the readable entries
in `partialResults`. An integrity failure never returns partial content.

Copy readable IDs directly from the results. Only use `relatedTopics` with
`matchMode: "topic"`. The query, alternatives and required terms share a
limit of 32 distinct index keys. Each single term or adjacent word pair
contributes a key. When splitting alternatives, retain all required filters.
For `compose_stack`, each entry in `goals`, `languages`, `frameworks` and
`constraints` must fit in 1–128 UTF-16 code units. A length violation returns
`AAS_SELECTION_INPUT_INVALID` with the field and limit before ID resolution.

On the first unfiltered topic page with `availableOnly: true`, product endpoints
can also return a `wordIndex` for individual metadata tokens from the agent's
query and alternatives. These addresses can fall outside phrase matches.
They never affect result counts, ordering or pagination. The optional directory
uses the existing in-memory index, skips requests above 32 distinct tokens,
and includes only complete groups with at least one ID outside this page.
The group limit starts at 24 readable IDs and decreases uniformly to fit 3 KiB.
An omitted group says nothing about whether a skill exists.

Each entry in `reviewed-bundles.json` binds catalog metadata, the main text and the complete file inventory. Before adding or updating a fingerprint, review all of those materials for suitability for teenage users and verify provenance and license notices. A new or changed bundle is excluded until reviewed. The catalog digest in stack manifests identifies the parent release for local validation. The health response separately gives the reviewed subset's digest and count.

The product tools accept existing arguments, add optional selection handles and expose the comparison tool. The automated smoke checks both the legacy and product tool lists against the selected runtime. Package the contents of that directory, including mcp.json and the logo. Upload the ZIP as a new version of the existing AAS Core plugin after the registered endpoint passes the deployed smoke test.

Releases with topic search support `matchMode: "topic"` and `relatedTopics` on each MCP endpoint. Topic search uses the same verified catalog as local MCP. The reviewed endpoint preserves its existing content access policy for discovery-only entries. Keep the search inputs and catalog identity fixed as you follow `nextCursor` to null for comprehensive requests.

See [how to refine a search](../../docs/users/aas-core.md#choose-how-to-refine-the-search) for explicit mode changes, first-page counts and direct cursors. On an empty first page, optional `browseCategories` lists the readable catalog's categories before filters. This lets the agent browse directly without a second directory lookup. The agent decides what to inspect. Search performs no background retries or additional asset reads.

For an audited selection, begin the first search with `startSelection: true`. Pass the returned private `selectionHandle` to subsequent searches, comparisons, composition, inspection and export. Treat it as a bearer credential. The response includes the UTC `expiresAt` timestamp. Transport sessions and audit sessions persist in Durable Object SQLite across eviction for 20 minutes from creation. A fresh transport session can resume an active audit. A selection error reports `AAS_SELECTION_EXPIRED` with `expiresAt` for TTL expiry or `AAS_SELECTION_NOT_FOUND` for an unknown, deleted or cross-endpoint handle. In either case, start a new selection and repeat the actual lookup and review operations.

`get_skill` and `compare_skills` return an `operationalCard` with author-declared prerequisites, provenance and limitations alongside catalog-verified availability and file inventory. Unknown declarations are null. Successful `compose_stack` and `inspect_stack` return `usageGuidance` with the exact catalog digest, GitHub release tag, selected IDs, targets and aggregate declared prerequisites. Use it to validate the manifest and install the pinned skills for the chosen targets.

When comparing guides, `operationalCard.provenance.declaredRisk` is the author’s label. It has no effect on search or selection. The `bundle` fields of the card distinguish the root guide (`guideBytes`) from the entire bundle (`totalBytes`). `hasScripts` and `hasReferences` check the `scripts/` and `references/` directories. `companionMarkdownCount` counts other `.md` files anywhere in the bundle, excluding the root `SKILL.md`. Use `list_skill_files` to see the actual paths.

Application throttles return HTTP 429 with `AAS_RATE_LIMITED`, `scope`, `retryable`, `retryAt`, `action` and `nextStep`. For `minute` and `init-minute`, retry after the next minute begins. For `ip-day`, `global-day` and `storage-day`, wait for the next UTC day. Both use the `Retry-After` delay in seconds. A `session` response directs the client to open a new session immediately and omits `Retry-After`. A temporary storage failure returns HTTP 503 with a retry delay. Do not retry in a tight loop.

### Testing shared Core changes

The Worker bundles a subset of the local Core API. A local MCP test can pass even when a helper is missing in that bundle. For changes to the Worker, shared Core modules, schemas or catalog build inputs, PR validation builds and tests the compiled Worker against the fresh preview in `source-prerequisites`. The same check runs in the metadata fallback when technical validation is needed.

To reproduce it in a disposable checkout, run `npm ci --ignore-scripts` and `npm run chain` at the repository root. In `apps/core-remote`, run `npm ci --ignore-scripts`, `npm run build` and `npm test`. The tests use local bindings and require no deployment credentials.

### Reviewing availability before a release

Run `npm run chain:generate` in a disposable candidate checkout, then run
`npm run core:review`. Every current ID needs a matching approval or a
reasoned exclusion. Source PRs can report pending decisions, but releases
cannot proceed until the queue is empty. Follow the [review procedure](../../docs/maintainers/maintenance-cycle.md#resolve-core-reviews-before-release).
Read the Core section of
`npm run check:aas-v1-catalog`. Expand the list of IDs without fingerprints.
For a machine-readable list, run `node tools/scripts/catalog_quality.cjs` and
inspect `availability.unrecorded`, `changed` and `absent`. An unrecorded ID
may be intentionally restricted. Review the complete catalog entry and all
bundled files as described above before recording a fingerprint. Never approve
the queue in bulk. Recheck the candidate and test search and exact reads on
`/mcp`, including a discovery-only case.

For a runtime-only manual deployment, select the current stable tag and
`preserve_catalog: true` for both dry run and deployment. This restores the
tag's review files after the runtime overlay. Before publication the candidate
must match the active catalog and review digests, version and counts. Do not
combine this option with a ledger change. Normal release builds are unchanged.

### Recovering a selection

Use the exact readable result ID from search and the relative path returned by
`list_skill_files` for that ID. A title, URL or repository path is not a bundle path.
Send only the returned `manifest` object to `inspect_stack`. For audited work,
use the same private handle through export. A standalone stateless inspection
checks the manifest but cannot establish a later export session.

Retrying the same composition preserves a successful inspection by digest within
the same active session. Changed manifests require inspection. Session expiry,
eviction from the bounded manifest list and switching endpoints require repeating
the relevant workflow. For export, omit `project.fingerprint` to let Core calculate
it from the project descriptor. Supplied fingerprints are checked. Inspect the
original evidence with its matching manifest.

### Reading aggregate usage

Group by outcome across all codes, including historical `ok`. One completed
search still uses the same metric operation and daily upsert. Successful
search RPCs use bounded status codes for hits and misses. Other calls use
the route and a bounded status label. No new table, scheduled write or additional lookup is needed.
The number of daily groups can increase. Keep small groups internal.

`AAS_S1_<profile>_<shape>_<scope>_<characters>_<detail>_<transport>`
uses R/F/L for reviewed/full/legacy and M/S for modern/session transport.
The transport is the incoming protocol, including for audited calls.
Noninitial cursors use only `AAS_S1_<profile>_PAGE_<transport>`.
Separate these from first pages and unfiltered browsing when comparing rates.

Other operations, including search errors and quota rejections, use
`AAS_T1_<profile>_<status>` with the same R (`/mcp`), F (`/mcp/full`) and
L (`/mcp/v1`) markers. The status preserves application codes, maps JSON-RPC
errors to `RPC_<digits>` and uses `OK` or `UNKNOWN` for the other labels.
Only private aggregates use these labels. Client errors keep their original codes.
For invalid skill IDs, bundle paths, stack manifests and selection evidence,
the private status adds `__<reason>` or `__<section>_<reason>` from the first
sanitized issue. For example, `AAS_T1_F_AAS_STACK_MANIFEST_INVALID__TARGETS_COUNT`
records one operation. Split at the first double underscore to compare with
earlier days. A reason describes a failed check, not who triggered it. Malformed
audit handles now count as RPC errors even when the response uses HTTP 200.

Run `node apps/core-remote/error-report.mjs < snapshot.json` offline on one
daily_tools array or an object with a tools array. Use integer calls with a UTC day number
(`day`) or ISO date (`dt`, YYYY-MM-DD). When present, both must agree. Keep snapshots separate to avoid counting the same day twice.
The six application columns (protocol, input, session, validation, availability
and other) sum to application errors. HTTP errors are separate and included in
completed operations. Throttles are separate and reflect only the supplied
ledger. Compare complete days with the same coverage. For partial days, check
the capture time separately. Recognized deployment smoke calls are excluded
at dispatch. Unidentified automated traffic cannot be separated from other
calls using these aggregates.

Traffic to an endpoint does not identify a particular app, directory, installation or person.

- BROWSE, ANY, ALL, TOPIC, MULTI and BATCH distinguish blank literal queries,
  literal modes, single or multiple distinct topic tokens, and alternatives.
- FILTER means required terms, categories or tags were present. Otherwise
  READ marks reviewed readable-only calls and OPEN covers the rest.
- U indicates at least one normalized non-ASCII query token. A covers all
  other cases. This cannot identify language.
- HIT means a positive total. ACCESS means only discovery entries matched.
  CONSTRAINED means filters were supplied, without assigning causality.
  MISSING_KEY and NO_OVERLAP use existing unfiltered term counts for
  non-batches. MISS covers unresolved cases. No query is retried.

For tool responses, the `Server-Timing` HTTP header reports admission and
dispatch durations in milliseconds. Dispatch includes session handling and
any asset wait. The nested `assets` duration measures wall time across download
groups, so do not add it to dispatch. The timer excludes client transport
and background metric writes. These per-response diagnostics do not create
additional stored counters or include request arguments.

In the existing Free account, open Durable Objects Data Studio for the QuotaGuard namespace and the named object `quota`. Run:

```sql
SELECT date(day * 86400, 'unixepoch') AS utc_day, tool, outcome, code,
       calls, round(1.0 * elapsed_ms / calls) AS mean_ms
FROM daily_tools
ORDER BY day DESC, tool, outcome;
```

The table spans 30 UTC days. Rows older than that are deleted on the next measured request. Filter to search calls to calculate the empty-result share. Count successful inspections and exports separately. Throttling counts are best-effort and can be lost on eviction before the next flush. Session restores are counted under `__session__` with outcome `recovered` and code `eviction`. Known deployment smoke sessions are excluded from completed tool and recovery metrics; rejections before session identification may include tests. Counters cover all public MCP endpoints and count operations. They cannot identify people, installs or the calling host. This uses the existing SQLite-backed Free binding with no log pipeline, external analytics, model calls or billing-plan change.

### Free-tier write budget

By default QuotaGuard updates one SQLite row per admitted request. The row contains the
UTC day and minute counters for one hashed IP, including session and selection
starts. On the first request after eviction or UTC rollover the guard sums
the current day's rows to recover the global count. Pruning deletes old rows
on the next active day. Tool metrics, alarms and session snapshots still
consume separate writes. The 50,000-request application ceiling is not a
guarantee of available platform capacity.

For an aggregate check in the same Data Studio object, use:

```sql
SELECT date(day * 86400, 'unixepoch') AS utc_day,
       count(*) AS ip_buckets, sum(hits) AS admissions
FROM quota_windows GROUP BY day;
```

On the transition day this query covers only new admissions. The guard adds
the previous version's unexpired counters from the quota table when enforcing
limits. Prefer a UTC day boundary for planned rollback to an older Worker,
which cannot see admissions recorded in quota_windows. Compare Cloudflare
rows written by namespace against admissions and tool volume after rollout.
SQLite total_changes() in local tests excludes platform and index overhead.

Each CoreSession has its own private SQLite database. Ordinary new sessions
use a single key through the [synchronous SQLite KV API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#synchronous-kv-api).
This avoids creating two application tables per handle. It uses the existing
Durable Object binding. There is no Workers KV namespace. Older SQL sessions
keep their layout. A large snapshot moves to chunked SQL in one transaction
and stays there until deletion. Rollbacks to a build without the single-key
reader can interrupt sessions created in the preceding 20 minutes.

The first expiry alarm removes
the trace and temporarily retains the expiry time. Deletion or final expiry
uses [deleteAll](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#deleteall)
to remove the database contents, metadata and pending alarm. Looking up an
unknown handle does not create tables. Keep the compatibility date on or after
2026-02-24 for atomic alarm removal.

### Optional external admission and usage counters

The Worker can use a separate Neon **Free Extended** project in Frankfurt for
admissions and aggregate tool counts. The Worker endpoint, catalog, transport
sessions, selection evidence and expiry alarms remain on Cloudflare. The
database receives an HMAC of the IP hash and UTC day, operation flags,
integer counters and a random, single-request ID generated by the Worker.
A separate best-effort query sends only the day, a single-use receipt digest,
tool name, outcome, status code and elapsed milliseconds. The same receipt
cannot count twice. No IP tag, search query, tool arguments, session handle or
result content travels in this update. Recovery and throttling metrics stay
in the existing Cloudflare table. The first recovery per active minute is
counted immediately. Further recoveries are coalesced until the next active
minute and may be lost on guard eviction. The old quota rows expire at UTC midnight.
Read the [privacy notice](https://aas-core.aas-core-remote.workers.dev/privacy)
and verify the actual plan, compute ceiling, transfer and storage allowances
before activation. Do not enable a paid project, automatic upgrade or a
credit-dependent fallback. A 0.25 CU fixed compute running for 31 days uses
at most 186 CU-hours. Measure network transfer separately.

1. In a dedicated empty Free Extended database `neondb`, create a login named
   `aas_admission` with no elevated roles, table access or schema creation
   privileges. Run [quota.sql](quota.sql) once as the database owner. The
   login needs only schema usage and execution of the two quota functions
   and, if enabled, the separate transport counter function below.
   Verify the grants and benchmark the intended workload in a separate
   synthetic project. Keep the owner connection out of the Worker.
2. Use the same stable tag and successful dry run as for a normal deployment.
   For the first binding only, supply the Actions secret
   `AAS_CORE_NEON_ADMISSION` as a JSON object with `connection` (the restricted
   pooled Neon URL with TLS and channel binding required), `key` (32 fresh
   random bytes encoded in lowercase hex) and `enableAt` (a UTC minute boundary
   in Unix milliseconds). Pass the secret through a protected input stream.
   Keep it out of shell arguments, files in the checkout, logs and artifacts.
   Schedule the switch early in a fresh UTC day and at least 15 minutes after
   deployment begins. Allow additional time for validation and monitoring.
3. Dispatch the protected main workflow with `deploy` and `bind_admission`
   enabled. The deploy step checks the restricted login with a non-mutating
   query and stages the secret with the candidate version. A signed, short-lived
   health check verifies the same connection from the Worker before activation.
   Public health checks do not contact Neon. Check the `quotaEnabledAt` value
   in `/health` against the intended schedule and verify both MCP
   transports before and after the switch. Ordinary deploys leave the
   existing secret and schedule intact. No binding is required for local mode.
4. On the activation day only, a new daily tag can trigger a read-only
   challenge. The old guard freezes at the cutover. Its daily and current
   minute counts carry over from both SQLite layouts. After that day there
   is no handover read. A transport failure can retry the same admission
   up to three times within 9.6 seconds with its original ID. A daily receipt binds it to the tag and class
   so that a committed operation cannot be counted twice. The retry never
   repeats a tool or opens a second quota window.
5. Before activation, a failed candidate can roll back to the previous
   version. After activation use a known version with the **same ledger and
   key**. A move back to local-only counters needs a coordinated UTC reset or
   an explicit transfer of current usage. Do not reset counters mid-day.

The external limiter keeps the per-IP limits of 2,000 admissions per day,
80 per minute and five stored session or selection starts per minute. It allows up to 90,000 admissions
per UTC day. A separate 90,000-unit estimate budgets one unit per legacy
request and audit operation, plus four per new stored session or
audit for alarms and cleanup. Prior admissions reserve eight units each on
the switch day. A request needing no units can continue after that estimate
is full. Track actual platform counters as well. Rejected traffic, recovery,
large snapshots, midnight carryover and platform overhead can consume quota
outside this estimate. The Worker request ceiling is independent of both.

For an existing v2 ledger, deploying the Worker alone leaves the previous
database limit in place. Compare the installed `admit` function, its owner,
signature, search path and grants with the previous reviewed version.
Test the update on synthetic traffic first. As the same owner, apply only
the `aas_quota_v2.admit` definition from [quota.sql](quota.sql) with
`CREATE OR REPLACE FUNCTION` in a short transaction with a lock timeout.
Check the installed definition and grants before committing. Keep the
tables, current counts, receipts and Worker binding intact. Existing starts
age out at the next minute. To restore the previous policy, replace the same
function from the previous reviewed revision. Keep both versions on the
same ledger throughout.

Read aggregate UTC days as the owner, without selecting per-address tags.

```sql
SELECT date '1970-01-01' + day AS utc_day, prior, admitted, modern,
       handshakes, discoveries, tools, audit_calls, audit_starts, units
FROM aas_quota_v2.daily ORDER BY day DESC;
```

These are admission counts, including smoke requests. They cannot identify
a particular client, person, installation or traffic source.

Completed tools exclude identified smoke checks. Add the previous local
counts when inspecting a day that spans the switch. A missing observation
does not cause a completed tool call to run again.

```sql
SELECT date '1970-01-01' + day AS utc_day, tool, outcome, code, calls,
       round(elapsed_ms::numeric / calls, 1) AS mean_ms
FROM aas_quota_v2.daily_tools ORDER BY day DESC, tool, outcome;
```

#### Private transport diagnostics

With the external ledger active and `AAS_TRAFFIC` set to `daily-v1`, each
outer MCP request with a definitive quota decision contributes at most one
observation. This includes probes that actually use MCP. Health checks, HTTP
validation failures, ambiguous admissions, internal handshakes, forwarded
selection calls and database retries do not add observations. Session-mode
and stateless traffic share the same totals. The local-only limiter never
sends these diagnostics.

The Worker maps methods to a fixed list before transmission. Other names
become `other` and an HTTP DELETE becomes `http-delete`. One independent
background increment sends the UTC day, method category and decision only.
It carries no tag, ticket, IP, user agent, endpoint, tool name, arguments,
request ID, session identifier or event timestamp. Only the running count is
stored per combination (at most 98 rows per UTC day). Totals are private,
cover 30 UTC days and are pruned on the next increment. Provider metadata
and recovery history follow the policies described in the privacy notice.

To enable this on an existing v2 deployment, check the free compute, storage
and transfer headroom first. Run [traffic.sql](traffic.sql) once as the v2
schema owner before deploying the Worker with the variable in
`wrangler.jsonc`. Verify that only the owner and the restricted login can
execute the function and the login cannot read or write the table directly.
Do not rerun `quota.sql`, rebind credentials or change the quota schedule.
There is one extra short Neon HTTP query per observed request, including
denials. No new Durable Object calls, paid plans or logging services are
required. Watch actual transfer and compute use. To stop counting, remove
the variable and redeploy or roll back to the prior Worker on the same ledger.
If retired permanently, remove the diagnostic data as owner so pruning does
not depend on further traffic.

Run as owner. Sum all cells for measured attempts, and all cells except
`admitted` for application 429s. A `session` refusal has already passed
admission and counts only once here. Include it with `admitted` to compare
with the admission ledger. An admission can still fail during dispatch.
Use the separate tool outcomes above to measure completed work.

```sql
SELECT date '1970-01-01' + day AS utc_day, method, decision, calls
FROM aas_quota_v2.daily_traffic
ORDER BY day DESC, method, decision;
```

The decisions cover the service request budget (`global-day`), estimated
storage budget (`storage-day`), daily and minute address limits (`ip-day`,
`minute`), shared session and selection starts (`init-minute`), and the
per-session or selection ceiling (`session`). A missing write is never
retried. Counts can be incomplete and exclude upstream refusals. Do not
add tool throttles to these totals or infer unique users from them.

#### Daily usage by endpoint

Run this read-only report against the active ledger. For Cloudflare SQLite,
replace `aas_quota_v2.daily_tools` with `daily_tools`. The day is the UTC Unix
day number. While Neon is active, read throttles separately from Cloudflare.
Exclude session recovery and keep unlabelled history separate, including the
period when only successful searches had endpoint labels.

```sql
WITH usage_by_route AS (
  SELECT day, CASE WHEN substr(code, 1, 7) IN ('AAS_S1_', 'AAS_T1_')
                     AND substr(code, 9, 1) = '_' THEN
           CASE substr(code, 8, 1) WHEN 'R' THEN '/mcp' WHEN 'F' THEN '/mcp/full'
                WHEN 'L' THEN '/mcp/v1' ELSE 'unclassified' END
         ELSE 'unclassified' END AS endpoint,
         outcome, calls, elapsed_ms
  FROM aas_quota_v2.daily_tools WHERE tool <> '__session__'
)
SELECT day, endpoint,
       sum(CASE WHEN outcome <> 'throttled' THEN calls ELSE 0 END) AS completed,
       sum(CASE WHEN outcome IN ('error','http-error') THEN calls ELSE 0 END) AS errors,
       sum(CASE WHEN outcome = 'throttled' THEN calls ELSE 0 END) AS throttled,
       sum(CASE WHEN outcome <> 'throttled' THEN elapsed_ms ELSE 0 END) AS dispatch_ms
FROM usage_by_route GROUP BY day, endpoint ORDER BY day DESC, endpoint
```

For each group, divide errors and total dispatch milliseconds by completed
calls for the error fraction and mean dispatch time. Leave both blank for
zero calls. Dispatch excludes admission and client network time. The report
cannot measure failures before dispatch, lost metric writes or percentiles.

### Official MCP Registry

[io.github.sickn33/aas-core](https://registry.modelcontextprotocol.io/?q=io.github.sickn33%2Faas-core) points to the public, read-only `/mcp/full` service. Run `node apps/core-remote/registry.cjs` to compare its live identity and metadata with the latest active listing. This check needs network access and no credentials.

After a successful production deployment, the registry job compares the server's reported version with `coreVersion` in `tools/lib/aas-v1/versions.js`. Only a newer matching implementation can publish. Catalog and plugin updates alone leave the listing unchanged. The job combines that version with `registry.json`, checks the pinned publisher, uses short-lived GitHub OIDC authentication and verifies the public record. Dry runs skip the job.

Published records are immutable. Change metadata alongside a new Core implementation version. If publication fails or its outcome is unclear, inspect the public record and run the read-only check before retrying the registry job. A registry failure does not roll back a healthy Worker.

### Recovering a missed topic on the hosted endpoints

On the first unfiltered topic page, `phraseRecovery` can explain why a two-
or three-word topic missed, even inside a successful batch. A missing pair
has zero occurrences in the catalog. For a single topic, `no-overlap`
means that each pair occurs but no guide contains all pairs. The more
general `no-match` leaves the cause open. Use the optional `retry` arguments
in a separate search only when word order can vary. Every word stays
mandatory. Before showing a retry, the Worker checks the intersection of
the individual words in its embedded topic index, respecting `availableOnly`.
A diagnostic without a retry makes no promise of a match. Carry over the selection handle separately for an audited call.

With `availableOnly: true`, `metadataGroups` can also give readable IDs for
the listed words in any order on a miss or a single catalog hit. A group
covering two words of a longer topic provides only partial evidence. Verify
the action in the guide. Neither field changes results, counts, cursors,
or the evidence trace. The Worker reuses the existing word index and
performs no background retry. Each optional list is capped at 1 KiB.
Broad groups are omitted in full. An absent field implies no conclusion.
