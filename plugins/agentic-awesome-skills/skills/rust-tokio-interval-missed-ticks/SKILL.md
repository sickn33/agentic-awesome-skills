---
name: rust-tokio-interval-missed-ticks
description: Choose and test Tokio interval behavior after missed ticks. Prevent unintended catch-up bursts and preserve the schedule required by the caller.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, tokio, timers, scheduling, async]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. Code and third-party material have separate terms."
---

# Rust Tokio Interval Missed Ticks

## When to Use

- A periodic Tokio task runs several iterations immediately after slow work finishes.
- An interval needs to keep its original phase or wait a full period after an overrun.
- A periodic loop needs a deterministic test for startup and missed ticks.

## Prerequisites

- The Tokio interval, its intended period, and the work scheduled after each tick.
- The expected startup time and policy for elapsed intervals.
- A current-thread test runtime with Tokio's `test-util` feature for a paused clock.

## 1. Record the actual scheduling contract

- Locate interval creation and where the loop awaits the next tick. Record the requested period and whether a task can take longer.
- Identify what each tick represents. Replay may matter for accounting. Refreshes that read only the latest state can often skip obsolete deadlines.
- Check startup behavior. `interval(period)` starts with an immediately available tick. `interval_at(start, period)` uses the supplied first deadline.
- In a fixture, capture the scheduled timestamp from `tick()` and the observed clock time. Overdue deadlines can be distinct even when the timer releases them together.

## 2. Choose the missed-tick behavior

- Use `Burst` when overdue ticks should be caught up against the original schedule. This is the default. Bound downstream work when replay can overload a consumer.
- Use `Skip` when the loop can skip past missed periods and resume at the next aligned deadline.
- Use `Delay` when the schedule can shift and the next deadline should follow the late tick by a full period.
- Both `Skip` and `Delay` can return one overdue tick immediately before scheduling future deadlines. Include the immediate invocation in the behavior contract.
- Set the policy before running the loop. If overlapping work is spawned, handle concurrency and cancellation separately from timer policy.

## 3. Test a representative overrun

- Use a paused clock. Start with a known deadline, advance several periods past it, and await ticks explicitly.
- Compare the observed spacing and scheduled timestamps to the expected policy. Make the test delay longer than the timer's documented precision threshold for missed-tick handling.
- Verify the first tick separately if the task must delay work at startup.
- Exercise the real work path when timer policy changes visible state, admission rate, or an external call.

## Example

Run [Observe deadlines after an overrun](references/observe-deadlines-after-an-overrun.md). It uses a 100 ms interval and a 350 ms clock jump to compare default Burst, Skip, and Delay.

## Limitations

- The paused clock verifies timer behavior. Production thread scheduling, work duration, and concurrency require separate checks.
- Timer policy controls tick timing. Idempotency, execution guarantees, and graceful shutdown belong to the caller.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses only synthetic timers and writes local build artifacts.
- Verify the action rate before changing production timer policy, especially when each tick performs a write or a request.

## Related Skills and Documentation

- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Tokio MissedTickBehavior](https://docs.rs/tokio/latest/tokio/time/enum.MissedTickBehavior.html)
- [Tokio interval_at](https://docs.rs/tokio/latest/tokio/time/fn.interval_at.html)
- [Tokio paused time](https://docs.rs/tokio/latest/tokio/time/fn.pause.html)
- [Tokio advance](https://docs.rs/tokio/latest/tokio/time/fn.advance.html)
