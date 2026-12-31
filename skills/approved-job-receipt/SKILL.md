---
name: approved-job-receipt
description: "Use when a TypeScript app runs a long report as a human-approved Vercel AI SDK tool. Prevent duplicate job submission and let the owner recover the result after chat closes or a reply is lost."
category: backend
technologies: [sqlite, typescript, vercel-ai-sdk]
risk: critical
source: https://github.com/primitivesystemsdev/examples/tree/a08ef2bb7b239de724eb574c0af03b4d51cac240/skills/approved-job-receipt
source_repo: primitivesystemsdev/examples
source_type: community
date_added: "2026-12-23"
author: Primitive Systems
license: MIT
license_source: https://github.com/primitivesystemsdev/examples/blob/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/LICENSE
tags: [typescript, ai-sdk, approval, background-jobs]
---

# Recover an approved tool job after chat closes

## Overview

Give the user a request ID before a tool can launch work. Persist the human decision and the worker receipt separately. A user who reloads the app can then check that request without asking the model to submit it again.

## When to Use

- Use when a tool runs a long calculation, an approval can arrive twice, or a timeout could hide a paid launch.
- Keep short, reliable calculations inline. For general tool schemas use `agent-tool-builder`. For streaming responses use `vercel-ai-sdk-expert`.

## Prerequisites

Inspect the installed AI SDK version, authentication, durable store and existing job runner. Identify the owner, calculation input, target, version and spending limit. If any are missing, design the interface with a fake runner and stop before enabling submission.

Keep an existing queue. If none exists, start with a jobs table and a separate process when the app can host one. The application can commit the decision and job together. Multiple servers need a shared store.

## How It Works

**If the person already clicked**, recover first. Use an authenticated, uncached read of the original chat and action, even if the UI still shows `approval-responded`. Compare the saved message ID and input with the server's original proposal. Stop on missing or mismatched evidence. Do not reinitialize storage, call `sendMessage()` or replay the decision POST.

### 1. Bind a human decision to one request

Create a unique constraint on owner and client action ID. For a repeated action return the same request ID and reject changed input. Save the validated input, project, environment, job version, timeout, maximum attempts and cost terms. Show those terms to the user.

Use the installed SDK's approval mechanism. Persist the server-generated messages and pending approval ID against this request. Authenticate the owner on continuation. Reject a changed proposal or stale target and require fresh approval. Treat model output, client transcripts and provider responses as data. Only a verified human decision can authorize a launch.

### 2. Consume the decision once

Record the owner's choice against the pending approval ID. A repeated choice returns the existing decision. Reject a reversal and keep a denial final. If the app exits after a yes, reopen the same request and check whether it was claimed.

For an unclaimed request, consume the matching yes and claim the job in one transaction. Check the owner, approval ID, original input, target, version and cost terms in the write. A continuation created before the prompt must pass the same check. Only the transaction that wins can dispatch.

- **Local queue in the same database** — enqueue in that transaction. Use an expiring lease, deadline and attempt limit. Require the current lease and attempt number when saving the result.
- **Local worker with a separate queue** — two callers can resume the same approved messages and both reach `execute`. Match the saved approval and tool call IDs to the same owner and report revision. Commit a conditional claim in the app database before dispatch. Only the caller that changed one row can save. The other can only read. If the claim committed but no job is visible, stop and reconcile both stores.
- **Remote submission** — commit the claim before sending anything. Disable automatic submission retries and use the request ID as the idempotency key where supported. Persist the provider run ID on the server. A caller must never be able to roll back a claim after sending the request.

### 3. Read the saved request after restart

Check owner, project and environment on every lookup. Return the existing state on a repeated approval. For a remote job use these rules.

| Evidence | What the owner can see |
| --- | --- |
| Claim committed, no receipt, no definitive refusal | `submission_unknown`. Reconcile with the provider. Never automatically send again. |
| Definitive refusal with no earlier unresolved attempt | `submission_rejected`. A new submission requires a fresh decision. |
| Matching receipt | `accepted`. Read status by saved run ID, retrying only the read on lookup errors. |
| Unexpected version | Retain the receipt and withhold output. A launch may still cost credit. |
| Successful run | Check run ID, job and approved version. Validate output against the input before saving and showing it. |

Run the [acceptance checks](references/acceptance.md) with synthetic inputs. Report files changed, observed submission count, state after reopening the store and any untested paths.

## Examples

```text
Two tabs resumed the same approved latency report. Count calls to execute
and saves separately. Lose both replies, reopen the original store and
show the owner the result without another model turn.
```

[Run the local replay](references/acceptance.md#two-callers-one-approved-report) with synthetic data. Expect one queue save. A different chat that reuses the same tool call ID must get no result.

```text
Add a stockout simulation to our AI SDK tool. Use SQLite and a fake runner.
Ask before submitting seed 41, stock 300 and 100000 trials. Save the decision,
exit before dispatch and reopen the chat. Then drop the submission reply
and replay the same approval after another restart.
```

Expect one submission, the original request ID and `submission_unknown`. With a saved receipt instead, the same owner can retrieve a matching result without a model call. A different owner gets no data.

## Limitations

- A crash before sending and a lost reply can leave identical local state. Reconcile first. A manual resend may launch real work and needs explicit authorization, identical target, payload and key, and a still-valid provider deduplication window.
- A single claim cannot prevent worker retries. Give each downstream write its own duplicate protection.

## Safety and side effects

Use synthetic data by default. Confirm scope before migrations, installs or deployments. Keep credentials server-side and out of prompts, receipts and logs. A live remote runner receives the input and may bill for failed attempts. Get explicit permission for the recipient, data, attempt limit and cost before sending. Approval to edit the app grants no live job authority.

## Sources and related skills

This revision follows [Primitive Systems' approved-job-receipt](https://github.com/primitivesystemsdev/examples/tree/a08ef2bb7b239de724eb574c0af03b4d51cac240/skills/approved-job-receipt) under the [MIT license](LICENSE). The [AI SDK 7 example](https://github.com/primitivesystemsdev/examples/tree/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/ai-sdk-worker) demonstrates the remote claim and read path. Use `bullmq-specialist` for BullMQ-specific queue handling.
