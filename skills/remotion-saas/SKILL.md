---
name: remotion-saas
description: "Design tenant-isolated render jobs for a Remotion application with retries and bounded costs."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [remotion-saas, video]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Remotion render jobs

## When to Use

Design tenant-isolated render jobs for a Remotion application with retries and bounded costs.

## Prerequisites

Define a versioned composition ID, validated props schema, asset ownership and limits on duration, dimensions and concurrency. Keep credentials server-side.

## How It Works

1. Derive a job key from tenant, request ID and payload digest. Reserve it atomically before enqueueing. Reject reuse with changed props and reconcile ambiguous provider responses before retrying.
2. Model queued, rendering, completed, failed and cancelled states. Accept only valid transitions and check tenant ownership again before issuing expiring output access.

## Examples

> A user double-clicks Export and the first request times out.

### Verification

Expect one reserved job and one provider submission. A different tenant requesting that job receives no output location. Late progress cannot reopen a completed job.

## Limitations

Queue delivery can repeat. A local idempotency record alone cannot prove provider acceptance. Do not submit a billable render during design.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/remotion-dev/skills/tree/5aa7ec5dea3e3f8dcb97345393b05a4f43648e1a/skills/remotion-saas)
