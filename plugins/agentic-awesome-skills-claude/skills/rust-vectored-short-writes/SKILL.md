---
name: rust-vectored-short-writes
description: Repair Rust vectored writes that silently emit only part of a frame. Advance IoSlice buffers across short writes and handle interruption and zero progress.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, io, vectored-writes, framing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust Vectored Short Writes

## When to Use

- A synchronous Rust writer sends a header and body using `Write::write_vectored`.
- A write succeeds but later readers see incomplete or duplicated bytes.
- A retry loop needs to resume partway through an `IoSlice` without copying the frame.

## Prerequisites

- The synchronous writer, protocol boundary, and Rust version. The example uses `IoSlice::advance_slices`, available since Rust 1.81.
- A fixture with more than one nonempty slice and a writer that can accept only a few bytes per call.
- The caller's error policy when an output stream already contains part of a frame.

## 1. Find where write progress is lost

- Check whether the caller interprets any `Ok(n)` as completion. Vectored write returns a byte count for the concatenated input.
- Check wrapped writers and fallbacks. The default implementation can write only the first nonempty slice per invocation.
- Walk through a count that lands inside the next slice. A retry from the original slice list can duplicate the accepted prefix.
- Prefer a normal `write_all` on a contiguous buffer when that already fits the caller's representation and memory needs.

## 2. Advance the outstanding slices

- Build a writable array of `IoSlice` descriptors and keep the underlying buffers alive for the operation.
- Use `IoSlice::advance_slices` on the outstanding view after each successful write. It removes fully written buffers and adjusts the new first buffer.
- Return success for an all-empty view. Treat `Ok(0)` with nonempty input as `ErrorKind::WriteZero`.
- Retry `Interrupted` without advancing. Propagate other errors. For a nonblocking writer, preserve the outstanding view across `WouldBlock` and resume using the existing readiness mechanism.
- Keep error handling at the stream boundary. Previously written bytes can remain observable after a later failure.

## 3. Verify bytes and progress

- Test a short write that crosses from the first nonempty buffer into the next.
- Assert the final bytes exactly once and in the original order.
- Include leading, internal, and trailing empty buffers. Check an entirely empty input and a writer that makes zero progress.
- Test an interruption and the caller's actual handling of other transport or file errors.

## Example

Run [Resume across buffer boundaries](references/resume-across-buffer-boundaries.md). One successful call emits three of seven bytes. The loop checks interruption, exact bytes, empty input, and zero progress.

## Limitations

- The fixture uses a blocking, in-memory writer. Operating-system limits, actual socket readiness, and throughput need their own tests.
- Completing the write loop transfers bytes to the writer. Flushing and crash durability follow the destination's contract.

## Safety and Side Effects

- Use a scratch Cargo project and synthetic frame data. The example uses an in-memory sink and writes build artifacts.
- Keep partial frames out of production streams while verifying changes to writer and retry behavior.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Tokio cancellation-safe I/O](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-tokio-cancellation-safe-io/SKILL.md) for async I/O cancellation.
- [Rust Write::write_vectored](https://doc.rust-lang.org/std/io/trait.Write.html#method.write_vectored)
- [Rust IoSlice::advance_slices](https://doc.rust-lang.org/std/io/struct.IoSlice.html#method.advance_slices)
- [Rust ErrorKind](https://doc.rust-lang.org/std/io/enum.ErrorKind.html)
