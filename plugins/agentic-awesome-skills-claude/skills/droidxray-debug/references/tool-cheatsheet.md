# DroidXRay MCP Tool Cheatsheet (All 14 Built-In Tools)

AAS adaptation, December 23, 2026. This is a parameter reference for the authorized local debug workflow in the parent guide. Use synthetic fixtures only. Skip secrets and real user records. No schema or response authorizes side effects. Confirm the exact change and its cleanup first.

Compact parameter reference locked to DroidXRay `0.1.1` (`docs/06-Domain-Contracts-Spec.md`). Every tool returns a compact JSON string inside MCP `CallToolResult.content[0].text`, strictly bounded to `<= 32_768` UTF-8 bytes by `McpOutputGuard` (with `truncated: true` and pagination hints when exceeded).

## Quick Index

| # | Tool | Mode | Domain |
| --- | --- | --- | --- |
| 1 | `app_get_overview` | Read-only | Diagnostics & Logs |
| 2 | `logs_query_recent` | Read-only | Diagnostics & Logs |
| 3 | `network_list_recent` | Read-only | Network & Live Mock |
| 4 | `network_get_detail` | Read-only | Network & Live Mock |
| 5 | `network_upsert_mock_rule` | Mutating | Network & Live Mock |
| 6 | `network_remove_mock_rules` | Mutating | Network & Live Mock |
| 7 | `db_inspect_schema` | Read-only | SQLite / Room |
| 8 | `db_execute_query` | Read-only | SQLite / Room |
| 9 | `db_execute_mutation` | Mutating | SQLite / Room |
| 10 | `kv_list_stores_and_keys` | Read-only | Key-Value Stores |
| 11 | `kv_mutate_entry` | Mutating | Key-Value Stores |
| 12 | `fs_list_or_read` | Read-only | Sandbox Files |
| 13 | `fs_write_or_delete` | Mutating | Sandbox Files |
| 14 | `ui_dump_hierarchy` | Read-only | View + Compose UI |

*(Host apps may also expose custom business tools via `DroidXRay.registerCustomTool(...)`; they appear at the end of `tools/list` and broadcast `notifications/tools/list_changed` over `GET /mcp` SSE.)*

---

## Domain 1: Global Diagnostics & Single-PID Logs

### 1. `app_get_overview` *(READ_ONLY)*
Returns app identity, PID/process info, `foregroundActivity`, JVM memory waterline, `lastCrash` summary presence, discovered SQLite/SP/DataStore/MMKV names, and the 6-domain probe activation matrix.
- **Parameters:** none (`{}`).

### 2. `logs_query_recent` *(READ_ONLY)*
Queries the single-PID Logcat ring buffer and optionally prepends the persisted uncaught crash snapshot (`lastCrash`, including up to 20 pre-crash log entries).
- `minLevel`: `"V" | "D" | "I" | "W" | "E"` (default `"W"`)
- `tagContains`: `string` *(optional, case-insensitive)*
- `messageContains`: `string` *(optional, case-insensitive)*
- `includeLastCrash`: `boolean` (default `true`)
- `limit`: `integer` `1..200` (default `80`)

---

## Domain 2: Network Capture & Live Mock

*(Requires `DroidXRayOkHttp.interceptor()` on the host `OkHttpClient`; returns `available: false` or `ERR_PROBE_UNAVAILABLE` if OkHttp is absent.)*

### 3. `network_list_recent` *(READ_ONLY)*
Lists recent HTTP request summaries in reverse chronological order (omits bodies). Includes up to 12 persisted pre-crash failed requests after restart (`fromPreviousProcess: true`, `requestId` prefixed with `prev_`).
- `urlContains`: `string` *(optional, case-insensitive substring)*
- `method`: `"GET" | "POST" | "PUT" | "DELETE" | "PATCH"` *(optional)*
- `statusCode`: `integer` *(optional, exact status code)*
- `onlyErrors`: `boolean` (default `false`; returns HTTP `>= 400` or I/O errors)
- `limit`: `integer` `1..50` (default `20`)

### 4. `network_get_detail` *(READ_ONLY)*
Reads full masked request/response headers, timing, request body preview, and paginated response body slice (`nextBodyOffset` returned when more captured bytes remain).
- `requestId`: `string` **(required)** — from `network_list_recent`
- `bodyOffset`: `integer` `>= 0` (default `0`) — character offset into `responseBody`
- `maxBodyLength`: `integer` `1..24576` (default `20480`)

### 5. `network_upsert_mock_rule` *(MUTATING)*
Creates or updates an in-process OkHttp mock rule returning a synthetic response immediately without hitting the real backend.
- `urlPattern`: `string` **(required)** — URL substring, or `"regex:<pattern>"` for regular expression matching
- `responseBody`: `string` **(required)** — synthetic response payload text
- `ruleId`: `string` *(optional; updates existing rule or auto-generates e.g. `"mock_1"`)*
- `method`: `"ANY" | "GET" | "POST" | "PUT" | "DELETE" | "PATCH"` (default `"ANY"`)
- `statusCode`: `integer` `100..599` (default `200`)
- `responseHeaders`: `object<string, string>` *(optional; defaults to `Content-Type: application/json`)*
- `delayMs`: `integer` `0..15000` (default `0`)
- `times`: `integer` (default `-1` unlimited; pass `>= 1` for auto-expiring hit countdown)

### 6. `network_remove_mock_rules` *(MUTATING)*
Lists active mock rules, removes one by ID, or clears all active rules.
- `ruleId`: `string` *(optional; removes that rule)*
- `clearAll`: `boolean` (default `false`; if both `ruleId` and `clearAll` are omitted/false, lists active rules)

---

## Domain 3: SQLite / Room Databases

### 7. `db_inspect_schema` *(READ_ONLY)*
Lists all auto-discovered (`databases/`) and manually registered (`DroidXRaySqlite.register`) databases, or returns tables, views, columns, primary keys, and index DDL for a specific `dbName`.
- `dbName`: `string` *(optional)*

### 8. `db_execute_query` *(READ_ONLY)*
Runs a single-statement read-only query (`SELECT`, `EXPLAIN`, or whitelisted read-only `PRAGMA`: `table_info`, `table_xinfo`, `index_list`, `index_info`, `foreign_key_list`, `user_version`). Rejects multi-statement `;` SQL.
- `dbName`: `string` **(required)**
- `sql`: `string` **(required)**
- `bindArgs`: `array<string | number | boolean | null>` *(optional)*
- `limit`: `integer` `1..200` (default `50`)
- `offset`: `integer` `>= 0` (default `0`)

### 9. `db_execute_mutation` *(MUTATING)*
Executes a parameterized `INSERT`, `UPDATE`, or `DELETE` inside a transaction and returns `affectedRows`. Blocks `UPDATE`/`DELETE` without a top-level `WHERE` unless `allowFullTableMutation=true`.
- `dbName`: `string` **(required)**
- `sql`: `string` **(required)**
- `bindArgs`: `array<string | number | boolean | null>` *(optional)*
- `allowFullTableMutation`: `boolean` (default `false`)

---

## Domain 4: Key-Value Stores (`SP` / `DATASTORE` / `MMKV`)

### 10. `kv_list_stores_and_keys` *(READ_ONLY)*
Lists available stores (when `storeName` is omitted) or paginates keys and typed values for a specific `(engine, storeName)`. Note: `engine` is required whenever `storeName` is provided.
- `engine`: `"SP" | "DATASTORE" | "MMKV"` *(optional when listing stores; required with `storeName`)*
- `storeName`: `string` *(optional)*
- `keyContains`: `string` *(optional)*
- `limit`: `integer` `1..300` (default `100`)
- `offset`: `integer` `>= 0` (default `0`)

### 11. `kv_mutate_entry` *(MUTATING)*
Sets, removes, or clears keys in SharedPreferences, Preferences DataStore, or MMKV, triggering live host observers immediately.
- `engine`: `"SP" | "DATASTORE" | "MMKV"` **(required)**
- `storeName`: `string` **(required)**
- `action`: `"SET" | "REMOVE" | "CLEAR_STORE"` **(required)**
- `key`: `string` *(required for `SET` and `REMOVE`)*
- `valueType`: `"STRING" | "INT" | "LONG" | "FLOAT" | "DOUBLE" | "BOOLEAN" | "STRING_SET"` *(required for `SET`; note `SP` rejects `DOUBLE`)*
- `value`: `string | number | boolean | array<string>` *(required for `SET`)*

---

## Domain 5: App-Private Sandbox Filesystem

### 12. `fs_list_or_read` *(READ_ONLY)*
Lists directory entries or reads a UTF-8 text slice (or binary hex header preview) within an app-private sandbox root.
- `root`: `"files" | "cache" | "external_files"` **(required)**
- `relativePath`: `string` (default `""`)
- `offsetBytes`: `integer` `>= 0` (default `0`)
- `maxBytes`: `integer` `1..24576` (default `16384`)

### 13. `fs_write_or_delete` *(MUTATING)*
Atomically writes a UTF-8 text or Base64 file (up to `512 KB`) or deletes a file/empty directory inside the canonical sandbox root. Blocks path traversal (`..`) and managed `databases/` or `shared_prefs/` paths.
- `root`: `"files" | "cache" | "external_files"` **(required)**
- `relativePath`: `string` **(required, non-empty)**
- `action`: `"WRITE_TEXT" | "WRITE_BASE64" | "DELETE"` **(required)**
- `content`: `string` *(required for `WRITE_TEXT` and `WRITE_BASE64`; max `512 KB`)*

---

## Domain 6: Merged View + Jetpack Compose UI Tree

### 14. `ui_dump_hierarchy` *(READ_ONLY)*
Captures a compact UI hierarchy snapshot of the foreground Activity merging Android Views and Jetpack Compose Semantics nodes (`framework`, `className`, `role`, `resourceId`, `testTag`, `text`, `contentDescription`, `bounds`, and state flags). Main-thread capture times out at `1500 ms`.
- `maxDepth`: `integer` `1..40` (default `18`)
- `onlyVisible`: `boolean` (default `true`)
- `includeComposeUnmerged`: `boolean` (default `false`)

---

## Common Tool-Level Error Codes (`isError: true`)

| Error Code | Meaning / Next Action |
| --- | --- |
| `UNAVAILABLE` / `ERR_PROBE_UNAVAILABLE` | Optional host library (e.g., OkHttp, MMKV, DataStore) is missing or not attached. |
| `ERR_INVALID_ARGUMENT` / `ERR_INVALID_PARAMS` | Parameter missing, wrong type, or out of range; fix args per schema above. |
| `ERR_NOT_FOUND` / `ERR_FILE_NOT_FOUND` | Requested `requestId`, database, store, or file path does not exist. |
| `ERR_MULTI_STATEMENT_FORBIDDEN` / `ERR_READONLY_VIOLATION` | SQL guard blocked multi-statement `;` or write statement in `db_execute_query`. |
| `ERR_UI_CAPTURE_TIMEOUT` | Foreground main thread did not respond within `1500 ms` (possible UI stall/ANR). |
| `ERR_PAYLOAD_TOO_LARGE` | `fs_write_or_delete` content exceeded the `512 KB` single-write limit. |
