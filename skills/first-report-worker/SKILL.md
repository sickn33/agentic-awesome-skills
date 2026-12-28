---
name: first-report-worker
description: "Use when moving a slow TypeScript report out of an HTTP request into a first background worker. Save before returning 202 and test recovery after the caller exits."
category: backend
technologies: [typescript, sqlite]
risk: critical
source: self
source_type: self
date_added: "2026-12-28"
author: Primitive Systems
tags: [typescript, http, background-jobs, reporting]
---

# Move one report out of an HTTP request

## Overview

Keep the existing calculation. Change which process calls it. A customer can close the tab, reopen the same report and get the same answer. Deliver a submit handler, an owner-scoped status lookup, a worker that can finish one job and a restart test.

## When to Use

- A customer requests one report that can outlast the web process. The app has no worker yet, or the developer needs a test before connecting the first report to an existing queue.
- Keep fast calculations inline. For a quota of items per scheduled run use `finite-batch-job`. For human approval of an AI SDK tool use `approved-job-receipt`. For BullMQ on Redis see `bullmq-specialist`.

## Prerequisites

Find the route, its server-side customer lookup, the report function, one synthetic input with a known answer and the project's test command. Identify where a second process can run and what storage both processes can reach after a restart. If these are unknown, work in a disposable test with synthetic customers and flag the missing deployment decisions.

## How It Works

### 1. Extract the calculation

Run the current handler with a fixed fixture. Move the calculation into an exported TypeScript function that takes plain data. Call it directly from the old handler and compare the result before changing delivery. Leave session checks, response headers and database connections outside the function.

Decide what the report means if data changes while it waits. For an invoice, freeze the ordered amounts in cents or save an immutable snapshot reference. Include the report revision. A worker reading current data instead must label when it read that data.

### 2. Save before replying

Reuse the app's queue or database. For one host with private persistent storage, a SQLite jobs table and one worker suffice for a trial. Multiple hosts need shared durable storage. If business changes and enqueueing must succeed together, use one transaction or a transactional outbox.

Give the caller a stable request ID before sending. Get the customer from the authenticated session. Bind the job to the customer and ID with a unique constraint. Keep the validated input and report revision immutable. In one transaction, insert a pending job or compare against the existing request. Reject changed input or revision with 409. Return 202 with a status URL only after the save commits. An uncertain commit must never look like a confirmed save.

### 3. Run one job and read the result

Start with one worker process. Load a pending input, release the database lock, call the same exported function and save its validated result only if the job is still pending. Bound runtime and attempts. A crash before the result is saved can leave the job pending. Confirm the old worker has stopped before restarting it.

If several workers can pick up the same job, use the queue's claim mechanism. For a jobs table, claim atomically with an expiry and attempt ID. Commit before calculating. Require that unexpired attempt ID when recording success or failure so a late worker cannot replace the result.

Check ownership on every read. Return 202 while pending, 200 with a validated result on success, or an explicit failure. Keep report responses out of shared caches. Never start work on a read. If the submit reply disappears, confirm the original customer, ID, input and revision with a read-only lookup before using the status URL. On a missing or unreadable queue, stop and find the original store. Resubmitting could create work.

## Examples

Give the coding agent this acceptance test. The numbers are expected results.

```text
Move my TypeScript invoice report to a worker. Keep the existing queue if present.
Use synthetic customers Alice and Bob. No live requests.
Start with the worker stopped. Alice submits november for [50,75,125] cents.
Require 202 and one pending job. Exit the request process.
Start a separate worker. A fresh reader should return count 3 and total 250.
Bob uses november for [7]. Drop the reply after commit and exit.
Confirm Bob's exact request without another save. Expect pending.
Try [8] under Bob's ID. Expect 409. A third customer gets no result.
Finish Bob's job. Read 7 for Bob and 250 for Alice. The next pickup is idle.
```

In a separate disposable test, force the first insert to roll back. Require no 202 and no runnable row. Record the observed job counts, response codes and result comparison. Distinguish tests you ran from expected behavior.

### Optional offline check

Use your project's tests first. For a working reference, see [our invoice route test at Primitive Systems](https://github.com/primitivesystemsdev/examples/blob/3931ff4d94c2ee129b1ae4f787591ae29d3a7803/examples/invoice-job/route.test.mjs.template). It uses a tiny sum so you can check the answers by hand.

If you already have that reviewed checkout, set `EXAMPLES` to its absolute root. Otherwise skip this check. Use Bash or Zsh on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. With permission, start in an empty private directory. The first command creates `invoice-worker/`. Skip the separate demo printed by the generator.

```sh
node "${EXAMPLES:?}/examples/first-worker.mjs" --init --example
```

Stop on any error. Inspect the generated report, route, worker and test. Get permission before running the check.

```sh
node --test invoice-worker/route.test.mjs
```

Expect two passing tests. The test calls Fetch handlers in fresh processes and runs the worker separately. It checks invalid requests, lost replies, conflicts and owner isolation. The built-in tests leave the rollback case and your application's sign-in to you. They use one worker, with no concurrent claims.

## Limitations

- A 202 does not guarantee a worker is running. Verify the worker can start independently and reach the same store.
- A worker can repeat a calculation after a crash. Sending invoices or charging a card requires separate duplicate protection.
- A local restart cannot prove production concurrency, throughput or recovery after disk loss.

## Safety and side effects

Use synthetic inputs and approved local files. The reference runs code with your permissions, writes local files and removes its temporary test copy. It opens no port and needs no account, package installation or paid service. Get separate approval before changing a real schema, deploying a worker or processing customer data.

## Sources and related skills

- [HTTP 202 Accepted](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.3)
- [SQLite transactions](https://www.sqlite.org/lang_transaction.html)
- Use `graceful-shutdown` to drain a worker that already runs.
