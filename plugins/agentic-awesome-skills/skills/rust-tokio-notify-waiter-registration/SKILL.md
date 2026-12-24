---
name: rust-tokio-notify-waiter-registration
description: Prevent stranded Tokio Notify waiters in a multi-consumer queue. Register before checking state and verify coalesced notifications deterministically.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, tokio, notify, concurrency, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. Code and third-party material have separate terms."
---

# Rust Tokio Notify waiter registration

## When to Use

- A queue has multiple receivers, uses Tokio `Notify`, and sometimes holds work while a receiver remains parked.
- Each producer calls `notify_one`, but two notifications can occur before receivers register.
- The receive loop needs to recheck shared state after a wake-up without retaining a completed future.

## Prerequisites

- Identify the queue, its shared state lock, and the order in which receivers check state and register.
- Confirm how producers publish state and which notification method they use.
- Prepare a deterministic schedule with two empty checks followed by two publishes.

## Workflow

1. **Reproduce coalescing.** Create two `notified()` futures without polling or enabling them. Let both consumers observe an empty queue, publish two values, and call `notify_one` for each. One permit is stored while neither future is registered.
2. **Register before checking the queue.** Pin the `Notified` future and call `enable` before checking for a value. This lets notifications target each registered waiter during the check-to-await window.
3. **Read shared state after every wake.** Treat a notification as a signal to look again. Release the queue guard before awaiting, then replace a completed notification future before the next attempt. Handle the application's queue closure and cancellation explicitly.
4. **Verify the original interleaving.** Assert one waiter remains pending with an item still queued in the old sequence. With registration, check that both waiters become ready and receive the two expected values.
5. **Run the receive loop entry point.** Verify startup when a signal is already pending, two concurrent receivers, and recovery after a wake with no item. Use an existing channel when its delivery and shutdown behavior fit the application.

## Example

Run [Register before checking the queue](references/register-before-checking-the-queue.md). The explicit poll sequence reproduces a waiter stranded with queued work. The corrected sequence and receive loop deliver both values.

## Limitations

- The fixture controls polling directly. The application should test real executor scheduling and task cancellation.
- `Notify` signals state changes. Queue storage, backpressure, and close behavior belong to the surrounding implementation.
- The example assumes a notifier and a short synchronous lock around the shared state.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses synthetic in-memory messages and local build artifacts.
- Keep lock ownership short and release it before asynchronous waits.
- Verify where queued work goes when a receiver is cancelled or the queue closes.

## Related Skills and Documentation

- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Tokio Notify and multi-consumer examples](https://docs.rs/tokio/latest/tokio/sync/struct.Notify.html)
- [Tokio Notified::enable](https://docs.rs/tokio/latest/tokio/sync/futures/struct.Notified.html#method.enable)
