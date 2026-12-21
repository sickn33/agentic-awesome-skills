---
name: rust-tokio-watch-updates
description: Fix Tokio watch receivers that apply a state twice or expect every update. Handle initial snapshots, mark the value actually read, and drain a final unseen value.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, tokio, async, watch, concurrency]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. Code and third-party material have separate terms."
---

# Rust Tokio Watch Updates

## When to Use

- A Tokio `watch` subscriber applies the same published state twice under a specific interleaving.
- A task starts with an unexpected configuration because it waits for `changed()` before reading its initial snapshot.
- A subscriber needs to handle the last unseen state before the channel closes.

## Prerequisites

- The sender and consumer loops that use `tokio::sync::watch`.
- An explicit delivery contract for latest state, initial state application, and sender shutdown.
- An observable action or small test sink that records the snapshots applied.

## 1. Establish the watch contract

- Verify the payload represents the latest state, such as a configuration or status snapshot. New sends can replace intermediate values before a subscriber reads them.
- Check whether every update needs separate delivery. A queue or stream with the required backpressure and reliability fits that contract.
- Plan initial application explicitly. A new receiver considers the subscription-time value seen, but a sender can replace it before the startup read. If startup must apply the current snapshot, read it with `borrow_and_update()` so the following `changed()` does not deliver that same publication again.
- Check shutdown behavior. `changed()` can yield a final unseen value after the last sender drops. Once the current value is seen and the channel is closed, it returns an error.

## 2. Mark the snapshot the consumer actually reads

- Look for `changed().await` followed by `borrow()`. The notification can mark one value seen while a newer send arrives before the borrow.
- Use `borrow_and_update()` for the loop snapshot so the newest value read is also marked seen for that receiver.
- Copy or clone the state in a short scope. A watch borrow holds a read lock. Release it before awaiting, doing long work, or sending another update.
- Preserve the receiver's intended processing contract. Two separate publishes can contain equal values, so suppressing identical application effects requires a deliberate equality or version policy.

## 3. Reproduce the ordering without sleeps

- Publish A and wait for `changed()` to acknowledge it. Publish B before reading the snapshot.
- Record which snapshot is applied and what the next `changed()` observes. A plain borrow can read B while leaving its first observation pending.
- Assert the corrected loop applies B once in this interleaving. Test a separate channel with an unseen final value when the sender closes.
- In a startup test, publish after subscribing but before the first snapshot. Check that the startup path applies that publication once when it enters the notification loop.

## Example

Run [Read and mark the latest value](references/read-and-mark-the-latest-value.md). It compares both borrow methods and checks that a closed sender leaves its final unseen value readable.

## Limitations

- The deterministic fixture stages a specific ordering inside one task. Test scheduling and load through the production entry point.
- A watch channel carries current state. Application processing can still fail after a snapshot has been marked seen, so persistence or retries need independent verification.

## Safety and Side Effects

- The example uses synthetic integers, one local runtime, and standard Cargo build output.
- Real subscribers may trigger reloads or writes. Use a disposable sink to validate startup, update, and closure behavior before applying the workflow to production.

## Related Skills and Documentation

- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Tokio watch channel behavior](https://docs.rs/tokio/latest/tokio/sync/watch/)
- [Tokio Receiver::borrow_and_update](https://docs.rs/tokio/latest/tokio/sync/watch/struct.Receiver.html#method.borrow_and_update)
- [Tokio Receiver::changed](https://docs.rs/tokio/latest/tokio/sync/watch/struct.Receiver.html#method.changed)
