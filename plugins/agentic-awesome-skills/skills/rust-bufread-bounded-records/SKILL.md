---
name: rust-bufread-bounded-records
description: Bound newline-delimited Rust BufRead records before accumulation. Verify the exact byte limit, delimiter handling, EOF, and oversized-record policy.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, io, bufread, parsing, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust bounded BufRead records

## When to Use

- A Rust importer checks the length only after `read_until` or `read_line` has collected an entire record.
- A newline-delimited format needs a byte budget and clearly defined delimiter and EOF behavior.
- An oversized record must produce an error before allocating for its full content.

## Prerequisites

- Identify the framing delimiter, accepted final-record format, and existing buffer ownership.
- Define whether the size limit counts the delimiter or any carriage return.
- Decide whether the reader is abandoned on error or has a documented resynchronization rule.

## Workflow

1. **Reproduce the late check.** Feed a finite record substantially larger than the allowed size. Measure the accumulated bytes and cursor position when the old reader rejects it.
2. **Set the bound before reading.** Wrap a mutable reader borrow in `Read::take` for a single record. With a limit of `N` payload bytes and a one-byte terminator, permit up to `N + 1` bytes so a valid exactly sized record can include its newline.
3. **Classify the result.** Strip the delimiter when present. Distinguish an empty record, true EOF before any bytes, an allowed final record without a delimiter, and any payload above the limit. Handle buffer errors and overflow explicitly.
4. **Honor the remainder policy.** A bounded read can leave part of an oversized record unread. Stop processing this reader when that is the contract. If the format requires resynchronization, implement and test it separately.
5. **Verify the real framing.** Check an exact-limit record, one byte over, a long record, adjacent records, an empty record, and EOF. Keep I/O timeouts and the input's record-specific validation in their appropriate layers.

## Example

Run [Read one bounded record](references/read-one-bounded-record.md). The legacy length check accumulates 32 KiB. The bounded reader stops after nine bytes for an eight-byte payload limit and distinguishes blank, exact-size, and unterminated records.

## Limitations

- The fixture removes only LF. A carriage return remains part of the payload under its byte-counting policy.
- The bound applies to bytes appended for one record. A buffered source can read ahead, and a reused vector can retain earlier capacity.
- A byte limit alone places no time limit on a blocking read.

## Safety and Side Effects

- Run the example in a scratch directory. It compiles one local test executable and uses synthetic byte slices.
- Avoid treating partial records as completed after a read error. Apply the application's explicit stream recovery policy.
- Keep size and delimiter semantics consistent with downstream decoding.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [BufRead::read_until](https://doc.rust-lang.org/std/io/trait.BufRead.html#method.read_until)
- [Read::take](https://doc.rust-lang.org/std/io/trait.Read.html#method.take)
