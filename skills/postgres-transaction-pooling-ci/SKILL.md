---
name: postgres-transaction-pooling-ci
description: "Diagnose and fix PostgreSQL transaction-pooling bugs (SQLSTATE 26000, session leaks, AWS RDS Proxy pinning) and verify fixes locally or in CI."
category: database
technologies: [PostgreSQL, Go, PgBouncer, Supabase, Neon, AWS RDS]
risk: safe
source: self
source_type: self
date_added: "2027-01-02"
author: glacerous
license: MIT
tags: [postgresql, connection-pooling, pgbouncer, supavisor, rds-proxy, ci]
---

# PostgreSQL Transaction Pooling CI Verification

## Overview

Application test suites that connect directly to PostgreSQL rarely catch transaction-pooling bugs. Session-scoped state (`SET`, temp tables, advisory locks, `LISTEN`, named prepared statements) survives on a dedicated socket, then fails in production behind Supavisor `:6543`, Neon `-pooler`, Cloudflare Hyperdrive, PgBouncer, or AWS RDS Proxy (where `DECLARE` cursors and `>16 KiB` statements silently pin sessions).

This skill covers a repeatable workflow to reproduce, diagnose, and fix those bugs before deploy, using `pgseam` (MIT, pure-Go v3 wire-protocol proxy) or manual checks against your driver config. Unlike `postgres-best-practices` (which covers general query/schema tuning), this skill focuses strictly on wire-protocol and session-state compatibility under transaction pooling.

## When to Use

- Debugging `ERROR: prepared statement "..." does not exist (SQLSTATE 26000)`.
- Reviewing RLS context setters (`SET` / `set_config`), advisory locks, temp tables, or cursors before enabling a transaction pooler.
- Preparing a service for Supabase Supavisor (`:6543`), Neon (`-pooler`), Cloudflare Hyperdrive, PgBouncer, or AWS RDS Proxy.
- Adding a CI gate that catches pooling regressions before merge.
- For general SQL query optimization or indexing, use `postgres-best-practices` instead.

## Prerequisites

- Local or CI PostgreSQL server and the app's existing test command (any language/driver speaking Postgres wire protocol).
- Optional CLI for deterministic backend swapping: `pgseam` (`go install github.com/glacerous/pgseam@latest`, `brew install glacerous/tap/pgseam`, GitHub Action `glacerous/pgseam@v0.2.1`, or GHCR image `ghcr.io/glacerous/pgseam:v0.2.1`).
- No production credentials, paid APIs, or external network writes during test runs. Always target a local or ephemeral CI database.

## How It Works

### 1. Identify the target pooler profile

Confirm which pooler runs in production so rules match real behavior:

| Pooler | Named `Parse` | `DISCARD ALL` / `DEALLOCATE ALL` | Statement size cap | Default effect |
| :--- | :--- | :--- | :--- | :--- |
| Supavisor (`:6543`) | Disallowed | Disallowed | Unlimited | Errors / `26000` |
| PgBouncer (`1.22+`) | `0` by default on `1.22`–`1.23`, `200` on `1.24+` | Allowed | Unlimited | LRU cache when nonzero (`pgseam` flags exceeding `--max-prepared`) |
| Neon (`-pooler`) | Up to `1000` (check deployed setting) | Allowed | Unlimited | LRU cache when nonzero (`pgseam` flags exceeding `--max-prepared`) |
| Cloudflare Hyperdrive | Supported for `postgres.js` / `node-postgres` (other drivers may not be supported; pass `--max-prepared 0`) | Disallowed | Unlimited | Errors on session leaks |
| AWS RDS Proxy | Disallowed | Disallowed | `16384B` | Pins session |

For PgBouncer and Neon, pass your deployed `max_prepared_statements` value with `--max-prepared` (`0` when disabled). The cap check is enforced by `pgseam`, not the pooler itself.

### 2. Reproduce bugs against a local or CI database

Route `DATABASE_URL` through `pgseam` using the matching `<profile>` (`supavisor`, `pgbouncer`, `neon`, `hyperdrive`, or `rds-proxy`):

- **Poolers that disallow named prepared statements** (`supavisor`, `rds-proxy`, `strict`, or `pgbouncer` with `max_prepared_statements = 0`): enable `--shuffle-backends --pool-size 2` so every `ReadyForQuery('I')` swaps onto a different upstream backend and fails session leaks live:

```bash
pgseam run --profile <profile> --shuffle-backends --pool-size 2 --format json --report-out pgseam.json --redact -- <test-command>
```

- **Poolers that multiplex named prepared statements** (`pgbouncer` with `max_prepared_statements > 0`, `neon`, or `hyperdrive` on supported drivers): omit `--shuffle-backends` and run in pass-through mode. Because `pgseam` does not re-prepare statements across swapped backends, shuffling triggers `cross-tx-bind` / `26000` false positives on apps that work on those poolers. Verify prepared-statement cache behavior against the deployed pooler separately.

```bash
pgseam run --profile <profile> --format json --report-out pgseam.json --redact -- <test-command>
```

If the client insists on TLS (`sslmode=require`), add `--tls=mitm` (default `--tls=reject` logs an explicit diagnostic). For incremental adoption on a legacy test suite, note that `--no-fail` and `--baseline` only suppress `pgseam` findings — if `--shuffle-backends` causes PostgreSQL itself to fail a test, `pgseam` still exits with the test command's failure code and early aborts can leave baselines incomplete. Fix live failures first, or record and compare baselines in pass-through mode (without `--shuffle-backends`) before enabling backend shuffling:

```bash
pgseam run --profile <profile> --write-baseline .pgseam-baseline.json --no-fail -- <test-command>
pgseam run --profile <profile> --baseline .pgseam-baseline.json -- <test-command>
```

If `pgseam` is unavailable, inspect driver configuration manually and search for the SQL patterns listed below inside migrations and data-access code.

### 3. Apply the smallest matching fix

| Symptom / rule ID | Fix |
| :--- | :--- |
| `named-prepared-stmt` / `SQLSTATE 26000` | Disable named prepared statements (`pgx`: `QueryExecModeExec` or `QueryExecModeSimpleProtocol`; `postgres.js`: `{ prepare: false }`; Prisma: `?pgbouncer=true`; `asyncpg`: `statement_cache_size=0`). |
| `cross-tx-bind` | Stop reusing named prepared statements across transactions; use unnamed queries or re-prepare inside the same transaction. |
| `sql-prepare` | Replace SQL `PREPARE`/`EXECUTE`/`DEALLOCATE` with parameterized driver queries. |
| `prepare-transaction` | Avoid 2PC (`PREPARE TRANSACTION`) on pooled connections. |
| `session-set` | Replace `SET` / `RESET` with `SET LOCAL` inside `BEGIN ... COMMIT`. |
| `set-local-outside-tx` | Wrap `SET LOCAL` and dependent queries inside an explicit transaction block. |
| `session-set-config` | Use `set_config(k, v, true)` inside a transaction instead of `false` or `NULL`. **AWS RDS Proxy:** `set_config(..., true)` still pins the session; use `SET LOCAL` inside an explicit transaction instead. |
| `temp-table` | Use `CREATE TEMP TABLE ... ON COMMIT DROP` inside a transaction; avoid temp views/sequences. **AWS RDS Proxy:** temporary tables still pin even with `ON COMMIT DROP`; avoid temp tables altogether. |
| `session-advisory-lock` | Replace `pg_advisory_lock*` with `pg_advisory_xact_lock*` inside a transaction. |
| `listen-unlisten` | Route `LISTEN`/`UNLISTEN` to a direct session-mode connection. |
| `cursor-with-hold` / `cursor-declare` | Paginate with `WHERE`/`LIMIT` (or keep cursors off RDS Proxy). |
| `session-discard` / `session-load` | Remove `DISCARD` and move extension loading to `shared_preload_libraries`. |
| `large-statement` | Keep individual SQL statements under 16 KiB on RDS Proxy (use query parameters or `COPY`). |

### 4. Verify the result

Re-run the same test command through `pgseam` (with the same `--shuffle-backends` setting chosen in Step 2) and confirm exit code `0` and `violations=0` (or only baseline-suppressed legacy items). Because `pgseam run` exits `0` if the test suite bypasses `DATABASE_URL`, assert nonzero proxy traffic from the JSON report in CI (JSON uses `connections`; text output prints `conns`):

```bash
jq -e '.connections > 0 and .queries > 0' pgseam.json
```

Confirm no production database DSN was used and that no temporary baseline or report files containing sensitive literals were committed.

## Examples

```text
User request: My Go pgx test suite passes locally against Postgres 18, but fails on Supabase :6543 with SQLSTATE 26000. Find and fix the pooling issues and verify in CI.
Inputs: Local Postgres DSN, Go test command (`go test ./...`), target pooler (`supavisor`).
Expected result: Running `pgseam run --profile supavisor --shuffle-backends --pool-size 2 -- go test ./...` surfaces `named-prepared-stmt`, `cross-tx-bind`, or `session-set` findings with exact SQL and fix hints. After switching pgx to `QueryExecModeExec` and scoping `SET` to `SET LOCAL` inside transactions, the rerun exits 0 with 0 violations.
```

## Limitations

- `pgseam` only observes queries executed by the test command; untested code paths are not covered.
- Wire-level findings have no source file path (SARIF output uses synthetic URI `pgseam-wire-session`).
- Pooled chaos mode refuses non-loopback bind addresses by design, so it cannot act as a shared staging proxy.
- For AWS RDS Proxy, pinning rules are static checks based on documented RDS Proxy behavior rather than AWS's proprietary proxy runtime. `pgseam` v0.2.1 does not flag `set_config(..., true)`, `CREATE TEMP TABLE ... ON COMMIT DROP`, or sequence-manipulation calls (`nextval`, `setval`), all of which still pin AWS RDS Proxy sessions — search for explicit `nextval`/`setval` calls separately.

## Safety and side effects

- Run only against local or ephemeral CI databases, never production.
- `pgseam run` passes traffic to the configured upstream database and executes the supplied test command; `--redact` replaces string literals in `pgseam` reports. It does not filter output printed by the test command, so review that output separately before it reaches CI logs.
- No credentials or telemetry are sent externally.
