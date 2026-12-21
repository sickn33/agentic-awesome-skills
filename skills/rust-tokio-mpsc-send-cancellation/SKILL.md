---
name: rust-tokio-mpsc-send-cancellation
description: Keep an owned message when a Tokio mpsc send loses a select race. Reserve capacity first and verify retry and receiver closure behavior.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, tokio, mpsc, cancellation, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. Code and third-party material have separate terms."
---

# Rust Tokio mpsc send cancellation

## When to Use

- A bounded Tokio `mpsc::Sender::send` branch races a deadline, cancellation signal, or shutdown branch.
- A cancelled send loses the only owned copy of the pending message.
- The caller must retain an unsent message for retry, return, or deliberate disposal.

## Prerequisites

- Identify the channel capacity, sender, receiving task, and cancellation policy.
- Determine what should happen to an unsent payload when admission is cancelled or the receiver closes.
- Prepare a test that keeps the channel full while completing the cancellation branch.

## Workflow

1. **Reproduce the ownership loss.** Fill a bounded channel and pass an owned message to a `send` future in `select!`. Complete the cancellation branch. Check that the receiver saw no new message and that the pending send released its owned message.
2. **Wait for capacity before transferring ownership.** Race `sender.reserve()` against the cancellation signal while retaining the message in the calling scope. When reservation succeeds, send it through the permit without another await in the handoff.
3. **Report each unsent outcome.** If cancellation wins or reservation finds a closed receiver, return the original value with the corresponding outcome. Keep queue retry and cancellation priority aligned with the application. Cancelling a reservation can lose its place in the wait queue.
4. **Verify the eventual handoff.** Check that cancellation returns the same value, a later reservation can deliver it once when space opens, and closing the receiver returns the unsent value.
5. **Validate the receiver contract.** Successful enqueue indicates handoff to the channel. If the caller needs confirmation that processing completed, verify its acknowledgement or other completion mechanism.

## Example

Run [Keep the message on cancellation](references/keep-the-message-on-cancel.md). A full channel cancels an owned send and a drop counter records the loss. The reservation path retains the payload, delivers it once on retry, and returns it when the receiver closes.

## Limitations

- The fixture uses a one-slot channel and an immediately ready cancellation signal. Real deadline behavior and concurrent sender priority need application tests.
- Cancelling a reservation preserves the payload while leaving queue ordering subject to the channel's reservation policy.
- Enqueue and processing can have different outcomes when shutdown or receiver failure follows a successful send.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses synthetic messages and writes build artifacts.
- Review the caller's retry policy and the receiver's processing semantics before requeueing externally visible actions.
- Keep permit lifetime short and release unused capacity when abandoning a reservation.

## Related Skills and Documentation

- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Tokio mpsc send](https://docs.rs/tokio/latest/tokio/sync/mpsc/struct.Sender.html#method.send)
- [Tokio mpsc reserve](https://docs.rs/tokio/latest/tokio/sync/mpsc/struct.Sender.html#method.reserve)
