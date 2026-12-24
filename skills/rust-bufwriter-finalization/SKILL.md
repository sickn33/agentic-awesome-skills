---
name: rust-bufwriter-finalization
description: Surface Rust BufWriter errors before reporting output success. Check explicit flush, recover buffered bytes, and keep writer completion separate from durability.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, io, bufwriter, errors]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust BufWriter Finalization

## When to Use

- A Rust command reports success while a buffered file, pipe, or response contains incomplete data.
- The last buffered write relies on scope exit to send its bytes to the inner writer.
- The caller needs to keep unwritten data after finalization fails.

## Prerequisites

- The synchronous writer stack and the success signal, such as a return value, rename, or completion message.
- The destination's flush and persistence requirements.
- A controllable test writer that can fail on write or on flush.

## 1. Trace the deferred write

- Find where `BufWriter` is created, how much data its buffer holds, and where the caller reports success.
- A successful small `write_all` may only have copied bytes into the buffer. Dropping the writer attempts to drain the buffer and discards errors from that attempt.
- Choose a fixture that fits in the buffer. An oversized payload may hit the inner writer earlier and hide the finalization bug.
- Check all nested writer layers. Compression, encoding, and protocol writers can each have their own completion operation.

## 2. Finalize while errors can be returned

- Call `flush()?` before reporting success. For `BufWriter` this drains its pending bytes and flushes the inner writer.
- Use `into_inner()` to recover the underlying writer after draining the outer buffer. When the underlying writer also needs a flush, call `flush()` explicitly.
- If the caller needs recovery after a failed flush, `into_parts()` returns the inner writer and the remaining outer buffer without another write.
- Track any accepted prefix before retrying. If the inner writer panicked, its accepted byte count can be unknown. Route recovery through the destination's existing retry contract.
- If crash durability matters for a file, check any required file and directory synchronization separately.

## 3. Verify success and failure

- Test a successful path and assert exact output bytes and any required inner flush.
- Test a small-buffered write whose eventual inner write fails. Assert the failure reaches the caller.
- Test an inner flush failure after writes succeed. Assert the success signal is still withheld.
- For a staged artifact, exercise the publish path only after the required finishing steps succeed.

## Example

Run [Report deferred write failures](references/report-deferred-write-failures.md). It demonstrates a successful return with lost data, recovers the unwritten bytes, and detects an inner flush failure.

## Limitations

- The fixture uses an in-memory writer. Real pipe behavior, disk errors, and durability need destination-specific tests.
- The fixture tests ordinary I/O errors. A panicking writer requires separate accounting for which bytes reached the destination.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses synthetic bytes and writes only local build artifacts.
- Ensure production output failures are surfaced at the program boundary before acknowledging completion.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md)
- [Rust BufWriter](https://doc.rust-lang.org/std/io/struct.BufWriter.html)
- [Rust BufWriter::into_inner](https://doc.rust-lang.org/std/io/struct.BufWriter.html#method.into_inner)
- [Rust BufWriter::into_parts](https://doc.rust-lang.org/std/io/struct.BufWriter.html#method.into_parts)
- [Rust File::sync_all](https://doc.rust-lang.org/std/fs/struct.File.html#method.sync_all)
