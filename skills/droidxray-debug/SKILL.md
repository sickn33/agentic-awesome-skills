---
name: droidxray-debug
description: "Debug running Android apps live via DroidXRay's in-process MCP server: OkHttp live mocking, Room/SQLite/SQLCipher, SP/DataStore/MMKV, View/Compose UI trees, and crash forensics."
category: development
risk: critical
source: https://github.com/XueHua-s/DroidXRay/tree/d1228a9b9e46283899c87bc538f0bbe4716a8173/skills/droidxray-debug
source_type: community
source_repo: XueHua-s/DroidXRay
license: Apache-2.0
license_source: https://github.com/XueHua-s/DroidXRay/blob/d1228a9b9e46283899c87bc538f0bbe4716a8173/LICENSE
date_added: "2026-12-22"
author: XueHua-s
tags: [android, debugging, mcp, okhttp, sqlite, room, jetpack-compose, mmkv, datastore, mobile]
---

# DroidXRay Live Android Debugging

## Overview

`droidxray-debug` teaches coding agents how to inspect and debug a **running Android debug build** through [DroidXRay](https://github.com/XueHua-s/DroidXRay)'s embedded in-process MCP server (14 tools) instead of guessing from static source code or relying on slow external `adb` screenshot scraping.

Whereas existing Android skills in this catalog focus on static development (`android-dev`, `android-jetpack-compose-expert`), ADB/build CLI automation (`android-cli`), or external UI testing (`android_ui_verification`, `android-ui-journey-testing`), `droidxray-debug` operates **inside the debug app process** to correlate live OkHttp failures, inject zero-rebuild HTTP mocks, query Room/SQLite/SQLCipher databases, inspect SharedPreferences/DataStore/MMKV stores, dump merged View + Jetpack Compose semantics trees, and read persisted post-crash snapshots (`prev_*`) after a crash and restart.

## When to Use

- Investigating why a button does nothing, login returns HTTP 401/500, or an API screen fails on a running Android debug build.
- Injecting temporary live OkHttp mock responses (`statusCode`, `responseBody`, `delayMs`, `times`) without rebuilding the APK.
- Inspecting or safely mutating live Room, SQLite, or SQLCipher tables inside a debug app.
- Reading or editing live SharedPreferences, Jetpack Preferences DataStore, or Tencent MMKV keys.
- Auditing merged Android View and Jetpack Compose semantics trees (`testTag`, `resourceId`, `bounds`, `clickable`, `enabled`) for layout or interaction bugs.
- Performing post-crash forensics after an Android debug build crashes and restarts (`app_get_overview` -> `lastCrash` + `prev_*` snapshots).
- Debugging React Native (`RKStorage`, `ReactNativeJS`), Expo, Flutter (`FlutterSharedPreferences`, `sqflite`), or Kotlin Multiplatform (KMP / Compose Multiplatform) Android builds over ADB.
- Use `android-dev` or `android-jetpack-compose-expert` instead for static code architecture or writing new features without a live debug session, and use `android-cli` for Gradle/SDK/emulator lifecycle commands.

## Prerequisites

- **Target app:** An Android debug build embedding `io.github.xuehua-s:droidxray` (with `releaseImplementation("io.github.xuehua-s:droidxray-noop:...")` for zero-footprint production builds).
- **Host connectivity:** Android device or emulator reachable over `adb` (default port `18080`, auto-fallback `18080..18099`), connected via either:
  - `droidxray-mcp-bridge` stdio bridge (`npx droidxray-mcp-bridge --url http://127.0.0.1:18080/mcp`, auto-runs `adb forward` and recovers sessions across restarts/crashes), or
  - Direct Streamable HTTP after `adb forward tcp:18080 tcp:18080` at `http://127.0.0.1:18080/mcp`.
- **Optional probes:** Standard SQLite files, SharedPreferences, MMKV, logs, sandbox files, and View/Compose UI trees auto-discover. Network capture/mocking requires `.addInterceptor(DroidXRayOkHttp.interceptor())`, Jetpack DataStore requires `DroidXRayDataStore.register("name", dataStore)`, and encrypted SQLCipher/in-memory DBs require `DroidXRaySqlite.register("name", db)`.
- **Network & cost boundaries:** Free, Apache-2.0, no cloud account or API key required. Binds to `127.0.0.1` by default with `Host`/`Origin` DNS-rebinding checks; optional LAN mode (`allowLanAccess = true`) requires a random Bearer token. No data is sent to third-party servers.

## How It Works

### 1. Preflight with `app_get_overview`

Always call `app_get_overview` first (no arguments) to verify connectivity and inspect:

- Host app identity (`packageName`, `versionName`, `debuggable`), PID, SDK level, and `foregroundActivity`.
- Whether `lastCrash` contains a persisted crash snapshot from the previous process run.
- Auto-discovered storage namespaces (`sqliteDatabases`, `sharedPreferences`, `dataStores`, `mmkvStores`).
- The 6-domain `probes` matrix (`ACTIVE` vs `UNAVAILABLE`) so you immediately know which optional bridges are attached.

### 2. Follow Domain Playbooks

1. **Auth / 401 / 500 API triage + live mock:**
   - Call `network_list_recent(onlyErrors=true)` and `network_get_detail(requestId="<id>")` (paginate large bodies with `bodyOffset`).
   - Correlate stored auth tokens via `kv_list_stores_and_keys` (`SP`, `DATASTORE`, or `MMKV`) or `db_execute_query`.
   - Test a fix or error-state UI without rebuilding via `network_upsert_mock_rule(urlPattern="/api/v1/login", method="POST", statusCode=200, responseBody="{\"ok\":true}", times=1)`.
   - Remove temporary mock rules with `network_remove_mock_rules` once finished.
2. **Database & KV inspection / safe mutation:**
   - Always inspect schemas first via `db_inspect_schema(dbName="<db>")` before running `db_execute_query` or `db_execute_mutation`.
   - Always pass parameterized values via `bindArgs` instead of string interpolation.
   - Check `kv_list_stores_and_keys` before calling `kv_mutate_entry`; confirm Kotlin/Java types before mutating `raw_mmkv` entries.
3. **Post-crash forensics:**
   - When `app_get_overview` reports a non-null `lastCrash`, inspect `crashType`, `exceptionClass`, `message`, and `stackTrace`, then correlate the final traffic/logs via `network_list_recent` (`prev_*` request IDs) and `logs_query_recent`.
4. **Merged View + Jetpack Compose UI tree:**
   - Confirm `foregroundActivity` is non-null, then call `ui_dump_hierarchy(maxDepth=18, onlyVisible=true, includeComposeUnmerged=false)` to inspect `framework`, `resourceId`, `testTag`, `text`, `contentDescription`, `bounds`, and interactive flags.
5. **Cross-platform Android builds:**
   - **React Native / Expo:** Inspect `AsyncStorage` in SQLite DB `RKStorage` (`catalystLocalStorage`), JS logs under `tagContains="ReactNativeJS"`, and `testID` as `testTag`.
   - **Flutter:** Inspect `sqflite` DBs, `FlutterSharedPreferences` (`SP`), and Dart logs under `tagContains="flutter"`.
   - **KMP / Compose Multiplatform:** Ktor `OkHttp` + `DroidXRayOkHttp.interceptor()` enables full capture/mocking, and `AndroidComposeView` exposes `@Composable` nodes directly in `ui_dump_hierarchy`.

### 3. Verify and Clean Up

- Confirm the fix by having the user re-trigger the action and verifying a clean status in `network_list_recent`, updated rows in `db_execute_query`, or clean UI state in `ui_dump_hierarchy`.
- Remove any temporary HTTP mock rules with `network_remove_mock_rules` and report any `UNAVAILABLE` probes or truncated outputs (`truncated: true`) explicitly.
- Consult [references/tool-cheatsheet.md](references/tool-cheatsheet.md) when you need exact parameter names, enums, bounds, and error codes for all 14 tools.

## Examples

```text
User request: "I tapped Login on my Android debug build and nothing happened—find out why and test a 200 response."

Inputs:
- Connected DroidXRay MCP server on http://127.0.0.1:18080/mcp (via droidxray-mcp-bridge)
- Foreground Activity: com.example.app.LoginActivity

Illustrative expected result (not a measured test):
1. app_get_overview confirms debuggable=true, OkHttp probe ACTIVE, and MMKV store "auth_prefs" discovered.
2. network_list_recent(onlyErrors=true) returns POST /api/v1/login -> 401 Unauthorized (requestId="req_42").
3. network_get_detail(requestId="req_42") shows response body {"error":"token_expired"} while kv_list_stores_and_keys(engine="MMKV", storeName="auth_prefs") reveals an expired refresh_token.
4. After user approval, network_upsert_mock_rule(urlPattern="/api/v1/login", method="POST", statusCode=200, responseBody="{\"ok\":true}", times=1) verifies the post-login navigation flow without rebuilding, followed by network_remove_mock_rules to clean up.
```

## Limitations

- **Debug builds only:** DroidXRay is disabled in release builds (`:droidxray-noop` stub); it cannot inspect third-party or production APKs.
- **Optional probe registration:** If the host app does not attach `DroidXRayOkHttp.interceptor()`, register `DataStore`, or register SQLCipher DBs, those probes report `UNAVAILABLE` and must not be inferred as "empty traffic" or "no databases".
- **Flutter rendering & Dart HTTP:** Flutter renders via `FlutterSurfaceView` (so `ui_dump_hierarchy` sees the outer `FlutterView` and native `PlatformView`s, not Dart widgets) and Dart `http`/`dio` bypasses Java `OkHttp`.
- **MMKV type ambiguity:** MMKV protobuf records do not store type tags, so entries return `typeHint: "raw_mmkv"` with candidate previews; do not guess types when mutating.
- **32 KB context guard:** Every MCP tool response is capped at 32 KB UTF-8 (`truncated: true`); use `onlyErrors`, `limit`/`offset`, `keyContains`, `tagContains`, and `bodyOffset`/`offsetBytes` pagination rather than assuming partial output is complete.

## Safety and side effects

- **Read-only vs state-mutating tools (`risk: critical`):** Nine tools are read-only (`app_get_overview`, `network_list_recent`, `network_get_detail`, `db_inspect_schema`, `db_execute_query`, `kv_list_stores_and_keys`, `fs_list_or_read`, `logs_query_recent`, `ui_dump_hierarchy`), while five tools mutate live debug app state (`network_upsert_mock_rule`, `network_remove_mock_rules`, `db_execute_mutation`, `kv_mutate_entry`, `fs_write_or_delete`).
- **Mandatory confirmation for destructive writes:** Never pass `allowFullTableMutation=true` to `db_execute_mutation`, `action="CLEAR_STORE"` to `kv_mutate_entry`, or `action="DELETE"` to `fs_write_or_delete` without explicit user confirmation in the current conversation.
- **Sandbox & hygiene boundaries:** `fs_write_or_delete` is restricted to `files`, `cache`, and `external_files` (max 512 KB per write) and blocks `databases/` and `shared_prefs/`. Always clean up temporary mocks with `network_remove_mock_rules`.
- **Secret redaction:** Never paste raw bearer tokens, session cookies, or credentials read from debug stores into commits, PRs, or external logs.

## Sources and related skills

- **Upstream repository:** [XueHua-s/DroidXRay](https://github.com/XueHua-s/DroidXRay) (pinned commit `d1228a9b9e46283899c87bc538f0bbe4716a8173`, Apache-2.0 — full notice retained in `LICENSE`).
- **Documentation:** [https://xhblog.top/DroidXRay/](https://xhblog.top/DroidXRay/) (`llms.txt` available at `https://xhblog.top/DroidXRay/llms.txt`).
- **Bundled reference:** [references/tool-cheatsheet.md](references/tool-cheatsheet.md) (exact schemas, enums, defaults, bounds, and error codes for all 14 tools).
- **Related skills in this catalog:** `android-dev`, `android-cli`, `android-jetpack-compose-expert`, `android_ui_verification`, `android-ui-journey-testing`.
