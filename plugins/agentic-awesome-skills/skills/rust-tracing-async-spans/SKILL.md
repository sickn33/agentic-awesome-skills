---
name: rust-tracing-async-spans
description: "Use when Rust tracing assigns async events to the wrong request, a span guard crosses await, or spawned work loses its expected span parent."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-01"
author: ShianMike
tags: [rust, tracing, tokio, spans, observability, async]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/bded8d8fb21948b851be7a4f873e6bbeced43890/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2815. Code and third-party material have separate terms."
---

# Rust Tracing Async Spans

## When to Use

- An unrelated task's event appears under a request or worker span.
- Async code holds a `Span::enter` or `Span::entered` guard when it can yield.
- Background work started from a request needs a verified parent or an explicit root.

## Prerequisites

- Record the `tracing`, subscriber, and async runtime versions. The fixture uses tracing 0.1.44, tracing-subscriber 0.3.23, and Tokio 1.54.1.
- Identify the expected parent for each important event and whether the event sets an explicit parent.
- Capture events with a local subscriber and synthetic identifiers so the test can inspect actual ancestry.

## 1. Trace where spans are entered

1. Inspect guard lifetimes in async blocks, including helpers called from those blocks. A span stays entered until the guard is dropped. Holding that guard across a pending await can leave the span active when another future is polled.
2. Check where the request span is constructed and where the work is polled. Span construction, task scheduling, and the event's contextual parent are distinct steps.
3. Inspect subscriber filters before diagnosing absent events or spans. A disabled span can change which parent the instrumentation captures.

## 2. Scope the span to execution

1. Wrap an async unit with `future.instrument(span)` and then await or spawn that future. The wrapper enters the span for each poll and exits it when that poll finishes.
2. Use `#[tracing::instrument]` for async functions if its argument capture matches the logging policy. Skip private or bulky arguments and record only the needed stable identifiers.
3. Use a synchronous scope or `span.in_scope(|| ...)` for work that finishes before any suspension. For spawned work, choose an intended parent when constructing its span or use `in_current_span()` when propagation is intentional.

```rust
use tracing::Instrument;

let span = tracing::info_span!("load_record", record_id);
let record = load_record(record_id).instrument(span).await?;
```

## 3. Test ancestry across a known yield

1. Force one future to wait on a channel and emit a contextual event from an independent future before releasing the wait.
2. Assert event identity and the actual parent from a subscriber layer, such as `Context::event_span`. Verify that the request's events still belong to its span on both sides of the wait.
3. Test disabled spans, explicitly rooted events, and propagation across spawned tasks separately when the production path relies on them.

## Example

Run the [structured parent-check fixture](references/async-span-parent-leak.md). It observes the misplaced event and verifies that instrumenting the future restores its expected parent.

## Limitations

- The fixture uses two futures on one Tokio thread, a oneshot channel, and a local subscriber. It does not exercise multi-thread scheduling, exporters, or distributed context propagation.
- Parent assertions depend on the subscriber and the filters in use. Include the production layer configuration in integration tests when those layers change ancestry or visibility.

## Safety and Side Effects

- The example records synthetic events in memory. Cargo writes scratch build files and a lockfile.
- Instrumentation changes observable event content and volume. Avoid putting request bodies, credentials, or private argument values into tracing fields.

## Related Skills and Documentation

- For broader Tokio patterns and task instrumentation, see [Rust Async Patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md).
- For tracing across process boundaries, see [Distributed Tracing](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/distributed-tracing/SKILL.md).
- The tracing APIs document [Span::enter](https://docs.rs/tracing/latest/tracing/struct.Span.html#method.enter), [Instrument](https://docs.rs/tracing/latest/tracing/trait.Instrument.html), and [Context::event_span](https://docs.rs/tracing-subscriber/latest/tracing_subscriber/layer/struct.Context.html#method.event_span).
