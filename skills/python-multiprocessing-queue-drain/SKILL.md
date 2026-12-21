---
name: python-multiprocessing-queue-drain
description: "Fix Python multiprocessing workers that hang at shutdown or lose queued results. Drain result queues while producers run and verify completion before joining."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [python, multiprocessing, queues, reliability]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Drain Python Multiprocessing Queues Before Joining

## Overview

Diagnose an apparent shutdown hang when a parent waits for workers that have queued results. Make completion depend on receiving the promised results and checking worker exits.

## When to Use

- A multiprocessing worker has returned from `Queue.put()`, but its parent is stuck in `Process.join()`.
- Small results complete and larger results stall at exit.
- A shutdown workaround made the hang disappear but sometimes drops buffered results.

## Trace the producer and consumer

1. Identify who calls `put()`, who calls `get()`, and what stops each side. With `multiprocessing.Queue`, `put()` can return while a feeder thread still has bytes waiting to enter the underlying pipe. A worker normally waits for that buffer to flush on exit.
2. Reproduce with a larger synthetic result and two observations. Have the worker acknowledge that `put()` returned through a separate signal. Check whether the process can exit when the parent waits without reading. Keep the demonstration bounded and drain afterward so the test can finish.
3. Test the start method used in production. For Windows `spawn`, keep the worker target importable, create the queue and worker from the intended multiprocessing context, and start children from a main guard.

## Drain results and verify completion

- Keep consuming while producers can still be blocked on output. Use an expected result count or a completion message per producer. A single sentinel is sufficient only when its sender can prove every producer is finished sending. Interleaving between producers is allowed.
- Check expected result identities and counts before reporting success. A completion message is an application signal. Reap each producer and inspect its exit code separately.
- Use finite waits and surface a failed or missing producer. A timeout on a queue read can show that progress stopped. It does not establish that the queue is empty or that the job succeeded.
- Avoid `Queue.empty()` or `qsize()` as the completion condition. Use `cancel_join_thread()` only for a documented path that can lose pending records. Treat forced termination while sharing a queue as a possible queue failure and rebuild the affected communication channel before retrying.

## Example

Run the [two-producer shutdown fixture](references/verify-drain-before-join.md). It reproduces an early join that cannot complete, verified draining followed by successful joins, and a worker exit with missing results.

## Limitations

- The example uses `multiprocessing.Queue` with a single consuming parent. `SimpleQueue`, manager queues, `JoinableQueue` task accounting, and pools have separate shutdown contracts.
- The injected failure exits before writing. A killed producer can leave a partial frame and break the queue. Read timeouts alone cannot recover a damaged channel.
- A successful in-memory drain does not prove downstream durability or replay safety.

## Safety and side effects

Run the proof with synthetic payloads and worker processes started by the test. Apply any forced cleanup only to those isolated processes. Do not use forced termination as the normal shutdown path for workers holding shared state.

## Sources and related skills

- [Python multiprocessing pipes and queues](https://docs.python.org/3.11/library/multiprocessing.html#pipes-and-queues)
- [Python multiprocessing programming guidelines](https://docs.python.org/3.11/library/multiprocessing.html#programming-guidelines)
- [Python Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/python-pro/SKILL.md) covers broader multiprocessing choices.
- [Async Python Patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/async-python-patterns/SKILL.md) covers queues and cancellation within an event loop.
