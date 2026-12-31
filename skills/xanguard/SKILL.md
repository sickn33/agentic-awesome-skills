---
name: xanguard
description: "Integrate Xanguard's real-time Twitter/X WebSocket and REST API for live tweets, deletes, follows, profile changes, image OCR, cursor replay, and twitterapi.io migration."
category: api-integration
technologies: [Twitter, X, WebSocket, REST, JSON]
risk: critical
source: https://github.com/xanguard-tech/xanguard-mcp-server
source_repo: xanguard-tech/xanguard-mcp-server
upstream_commit: 481f2fa4432a92bd2083325c8abfb9d5fbbc823d
source_type: community
date_added: "2026-12-30"
author: Xanguard
tags: [twitter, x, websocket, rest-api, real-time, social-media, crypto, alerts]
license: MIT
license_source: https://github.com/xanguard-tech/xanguard-mcp-server/blob/481f2fa4432a92bd2083325c8abfb9d5fbbc823d/LICENSE
---

# Xanguard Real-Time Twitter/X API

## Overview

Guide for integrating Xanguard's B2B real-time Twitter/X WebSocket and REST API (`https://api.xanguard.tech`, `wss://api.xanguard.tech`). Covers live tweet, reply, quote, repost, deleted-tweet, follow/unfollow, new-follower, and profile-change streaming, configurable image OCR, cursor reconnect replay, bulk REST lookups, and drop-in `twitterapi.io` migration.

## When to Use

- Building a bot or backend that consumes real-time Twitter/X events over WebSocket.
- Migrating an existing `twitterapi.io` WebSocket or REST integration by changing host and API key.
- Querying public X profiles, tweets, timelines, or followings via REST with a `dt_` API key.
- Use a different skill for posting tweets, sending DMs, or authenticated X writes (Xanguard is read and monitor only).

## Prerequisites

- An active Xanguard B2B API key (`dt_` prefix, paid plans start at $49/month for 10 tracked handles; 24-hour evaluation keys are available via https://xanguard.tech/contact/).
- Network access to `https://api.xanguard.tech` and `wss://api.xanguard.tech`.
- Pass keys via `Authorization: Bearer <KEY>` or `X-API-Key: <KEY>` header (never as `?api_key=` on REST, which returns HTTP 401).

## How It Works

### 1. Establish the inputs

Confirm whether the user wants Native multi-event WebSocket (`wss://api.xanguard.tech/v1/dt/realtime/ws`), drop-in `twitterapi.io` WebSocket (`wss://api.xanguard.tech/twitter/tweet/websocket`), or REST lookups (`https://api.xanguard.tech`). Read secrets from `XANGUARD_API_KEY`; never hardcode keys.

### 2. Perform the task

- Native WS: wait for `op: 10` (`HELLO`), send `op: 2` (`LOGIN`) with `api_key` and optional `since_id` (must include the `evt_` prefix, e.g. `evt_1900000000000000001`), start `op: 1` heartbeats every 30 seconds after `op: 4` (`READY`), and handle `op: 0` events (`twitter.post.new`, `twitter.post.update`, `twitter.tweet.deleted`, `twitter.following.new`, `twitter.following.removed`, `twitter.follower.new`, `twitter.profile.update`).
- Replay caveat: without `late_delivery` enabled, replayed tweets older than 30 seconds are dropped on reconnect. Only after explicit approval of the account change, use `PATCH /v1/dt/late-delivery` with `{"enabled": true}` for delayed recovery. Replay is bounded by the server’s event and time limits. Check for gaps and report incomplete recovery.
- Compat WS: upgrade with header `x-api-key: <KEY>` and optional `?since_id=<id>` (accepts raw numeric tweet ID or `evt_<id>`).
- REST: check status (`GET /v1/dt/status`), manage handles (`GET` or `POST /v1/dt/targets`, `DELETE /v1/dt/targets/{handle}`), toggle OCR (`PATCH /v1/dt/ocr` with `inline`, `followup`, or `off`; note `off` also disables Phase-2 media recovery), toggle late delivery (`PATCH /v1/dt/late-delivery`), toggle early/timing mode (`PATCH /v1/dt/immediate`), and look up profiles or tweets (`GET /v1/dt/profile-lookup/{handle}`, `GET /v1/dt/tweet/{id}`).
- Disconnect handling: branch on `d.code` (not `d.reason`). Stop on `key_missing`, `key_malformed`, `key_unknown`, `key_expired`, `key_deactivated`, `login_invalid`, or `subscription_expired`. Wait `d.retry_after` seconds on `key_blocked`, `ip_blocked`, or `too_many_connections`.

### 3. Verify the result

Confirm `op: 4` (`READY`) or `{"event_type":"connected"}` on WebSocket, and `200 OK` with `{"ok": true}` on `GET /v1/dt/status`. Merge twitter.post.update fields into the stored event even when the ID repeats. Deduplicate identical deliveries by `event_id` for tweets, `event_id + ":" + data.id` for follow events, and `event_id + ":" + data.tweet_id` for deletes only when `data.tweet_id` is non-null.

## Examples

Illustrative request (no key stored in repository):

```text
User request: Connect to Xanguard's Native WebSocket using XANGUARD_API_KEY and replay missed tweets from the last 15 minutes.
Inputs: XANGUARD_API_KEY environment variable, last seen evt_ event ID.
Expected result: Checks current settings and requests approval before enabling late_delivery via PATCH /v1/dt/late-delivery, connects to wss://api.xanguard.tech/v1/dt/realtime/ws, sends op 2 LOGIN with since_id prefixed by evt_, receives op 4 READY, and streams missed and live events.
```

## Limitations

- Account settings and monitoring targets are writable. Social content is read-only: cannot post, reply, like, follow, or send DMs.
- Requires a paid Xanguard B2B key (or free 24-hour evaluation key) for authenticated endpoints; only public status metadata at `https://xanguard.tech/speed.json` is unauthenticated.
- Maximum 5 concurrent WebSocket connections per key (10 on plans of 125+ tracked handles).

## Safety and side effects

Require explicit approval before any target or account change. Documentation-only skill with no executable scripts. Sending requests reaches only `api.xanguard.tech` using the user's own `XANGUARD_API_KEY`. Never commit API keys, log headers, or request X login passwords or cookies.

## Sources and related skills

- Docs: https://docs.xanguard.tech/b2b/
- REST Reference: https://docs.xanguard.tech/b2b/rest/
- OpenAPI: https://docs.xanguard.tech/openapi.json
- Machine-readable skill spec: https://docs.xanguard.tech/SKILL.md
- Public latency feed: https://xanguard.tech/speed/
- Upstream repo: https://github.com/xanguard-tech/xanguard-mcp-server
