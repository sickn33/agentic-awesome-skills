---
name: rust-tokio-broadcast-lag
description: Recover a Tokio broadcast receiver after Lagged. Verify retained messages, resynchronize revisioned state, and avoid duplicate updates after a snapshot refresh.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-02"
tags: [rust, tokio, broadcast, async, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. Code and third-party material have separate terms."
---

# Rust Tokio broadcast lag recovery

## When to Use

- A Tokio `broadcast` receiver stops processing after a burst or a slow interval.
- A consumer of incremental updates needs to recover when older messages were overwritten.
- Refreshing state after `RecvError::Lagged` can reapply deltas already included in the refreshed snapshot.

## Prerequisites

- Identify the bounded channel, all publisher paths, and the receiver loop.
- Find the consumer's loss policy. A revisioned state consumer needs an authoritative snapshot or a replay source.
- Choose a deterministic test that fills the buffer before the receiver reads. The example uses Tokio 1.54.1 with the `rt` and `sync` features.

## Workflow

1. **Reproduce a full buffer.** Use a capacity of two and publish three updates before calling `recv`. A receiver behind the retention limit reports `Lagged(skipped)` and moves its cursor to the oldest retained update. Further sends can overwrite that update before the consumer reads it.
2. **Handle the receive outcomes explicitly.** Process `Ok(update)` according to the consumer's policy. Handle `Lagged` as a gap and record the skipped count. Handle `Closed` after retained messages have been consumed and the last sender has dropped. Review loops that terminate on every error or discard errors with `.ok()`.
3. **Recover the state that needs every update.** Refresh the latest authoritative snapshot or replay from a durable source on lag. For a snapshot with a revision, subscribe before obtaining the initial snapshot and keep the receiver across resync. Skip retained updates already represented by its revision, then apply later updates in order.
4. **Check the publisher's ordering guarantees.** Publish an update only after its matching revision is available from the authoritative source. Verify that unseen revisions are contiguous before applying deltas. If the consumer observes another gap, use its resync, replay, or failure policy.
5. **Verify recovery and shutdown.** Assert the missed count, the retained revisions, the refreshed state, one newer applied revision, and the final `Closed` result. Include any repeated resync and side-effect checks the application needs.

## Example

Run [Recover a lagging receiver](references/recover-a-lagging-receiver.md). It reproduces a receive loop exiting on lag and verifies that a snapshot refresh skips two already-applied deltas, processes a fresh revision, and drains before closing.

## Limitations

- The fixture models a single ordered publisher and a snapshot held in memory. Concurrent producers, remote snapshots, and durable replay need their own tests.
- The bounded channel keeps only its configured retention range. Workflows that require delivery of every update need a durable or backpressured source.
- Larger buffers change the lag threshold and memory use. Confirm the consumer's recovery policy under a burst larger than the effective capacity.

## Safety and Side Effects

- Run the example in a scratch project. Cargo writes local build artifacts and the fixture uses synthetic counters.
- Keep a snapshot refresh and any retry within the application's I/O policy. Run tests that verify retained events do not repeat writes or notifications after resync.
- Validate the application's existing ordering, cancellation, and shutdown contract before deploying a receiver change.

## Related Skills and Documentation

- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Tokio broadcast lag and closing](https://docs.rs/tokio/1.54.1/tokio/sync/broadcast/index.html#lagging)
- [Tokio broadcast receiver](https://docs.rs/tokio/1.54.1/tokio/sync/broadcast/struct.Receiver.html#method.recv)
