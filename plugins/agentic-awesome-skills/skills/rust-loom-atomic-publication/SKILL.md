---
name: rust-loom-atomic-publication
description: "Use when a Rust reader sees a ready flag but stale data, or when atomic ordering needs a reproducible Loom model instead of a scheduling stress loop."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, loom, atomics, concurrency, memory-ordering, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/68c4c31de2b6617e08c7094dcc97bc9163e910de/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2818. Code and third-party material have separate terms."
---

# Rust Loom Atomic Publication

## When to Use

- A reader observes an atomic ready flag and then sees stale state from a separate location.
- A producer and consumer depend on atomic memory orderings that ordinary thread tests rarely exercise.
- A proposed ordering change needs a failing baseline and a passing model of the same protocol.

## Prerequisites

- Identify the published data, the exact atomic that signals readiness, and every thread that reads or writes them.
- State the invariant and whether the signal is published once or can be reset or reused.
- Record Loom and Rust versions plus any model bounds. Use Loom types for the synchronization that must participate in exploration.

## 1. Model the publication boundary

1. Reduce the flow to the writer, reader, initial state, and required observation. Keep a synthetic old value distinct from the published value.
2. Use `loom::sync::atomic` and `loom::thread::spawn` within `loom::model`. If testing a real crate, route the same synchronization logic through a model configuration instead of maintaining an independent copy that can drift.
3. Observe the flag and data before joining the writer. Waiting for the writer first can supply synchronization that hides the bug being tested.

```text
Initial state  ready=false, value=0
Writer         publishes value=42, then sets ready=true
Reader check   if ready=true, value must be 42
```

## 2. Make the synchronization explicit

1. Establish which write must become visible after the reader sees the flag. `Relaxed` keeps a single atomic operation indivisible but does not establish the needed ordering for another location.
2. For one-shot publication, store the flag with `Release` after writing the payload. Load the same flag with `Acquire` before reading the payload. The ordering depends on the acquire load observing the corresponding release or an applicable release sequence.
3. When the state has multiple writers, repeated publication, ownership transfer, or a shutdown protocol, model those cases separately. Prefer an existing channel, lock, or one-time initialization primitive when it already expresses the contract.

## 3. Verify the same invariant on both paths

1. Run the relaxed model and require a counterexample for the intended payload assertion. Confirm that the failure came after observing the flag.
2. Use the same model with the corrected ordering. Keep values, control flow, and assertions the same so the difference tests the synchronization change.
3. Document bounds or skipped paths if the model is reduced to limit runtime. Keep ordinary tests for integration behavior and platform assumptions outside the model.

## Example

Run the [one-shot publication fixture](references/stale-value-after-ready.md). It checks relaxed, one-sided, and paired release/acquire variants with the same data and expected observation.

## Limitations

- The fixture models one writer and one readiness flag. It does not cover repeated publication, memory reclamation, unsafe references, or real operating system scheduling.
- Passing Loom tests gives evidence for the modeled primitives, executions, and bounds. External synchronization and the full application still need their own verification.

## Safety and Side Effects

- The fixture models synthetic state in memory. Cargo writes the scratch lockfile and local test artifacts.
- A production synchronization change can alter state visibility. Review every caller that publishes or consumes the data before changing the ordering.

## Related Skills and Documentation

- For general Rust development, see [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md).
- For Tokio tasks and async concurrency patterns, see [Rust Async Patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md).
- See [Loom test guidance](https://docs.rs/loom/latest/loom/), [Loom model bounds](https://docs.rs/loom/latest/loom/model/struct.Builder.html), and Rust's [atomic ordering documentation](https://doc.rust-lang.org/std/sync/atomic/enum.Ordering.html).
