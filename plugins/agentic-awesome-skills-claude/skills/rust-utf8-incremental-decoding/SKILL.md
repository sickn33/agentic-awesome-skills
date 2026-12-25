---
name: rust-utf8-incremental-decoding
description: Decode Rust UTF-8 across byte chunks without corrupting split characters. Verify decoder state, malformed input, and unfinished sequences at EOF.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, utf-8, encoding, streaming, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust incremental UTF-8 decoding

## When to Use

- A Rust reader turns each physical byte chunk into text and inserts replacement characters into valid input.
- The same stream decodes differently when the input buffer size changes.
- A decoder must distinguish an incomplete sequence from malformed input and handle EOF.

## Prerequisites

- Confirm that the input contract is UTF-8 and identify its logical stream boundary.
- Identify how the application reports invalid bytes and what it does with decoded prefixes on errors.
- Capture an input with characters that span two or more physical reads.

## Workflow

1. **Reproduce the split.** Decode the complete UTF-8 input and then decode each physical chunk independently. Compare exact output. A partial code point can be valid when the next chunk arrives.
2. **Keep decoder state across reads.** Create one incremental decoder per logical stream. Feed physical chunks with the final-input flag unset. Reserve sufficient output capacity and check the decode status and how much input it consumed.
3. **Choose the malformed-data behavior.** A strict decoder returns a malformed result and lets the caller reject the value. Apply replacement only if the declared policy permits it. Preserve the application's BOM behavior.
4. **Finish at the logical boundary.** Send the final-input indication at EOF or the end of a framed record. Check for an incomplete code point. Publish the decoded value only if the complete operation succeeds when the caller expects all-or-nothing parsing.
5. **Verify multiple chunk sizes.** Check full input, split two- and four-byte code points, malformed bytes, and a truncated final character. Test backpressure or bounded output separately when the source produces large records.

## Example

Run [Decode across byte chunks](references/decode-across-byte-chunks.md). Independent chunk decoding corrupts valid text. An incremental decoder preserves it for every tested chunk size, rejects malformed UTF-8, and detects a truncated final sequence.

## Limitations

- The fixture collects a short decoded value and keeps a leading UTF-8 BOM as a character. Production readers need their own framing, memory, and BOM policies.
- Output capacity can exceed actual text size. Check memory use with representative inputs.
- The example checks malformed input and EOF. Input I/O errors and cancellation require separate tests.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It writes local build artifacts and decodes fixture bytes.
- Keep raw data out of diagnostic output when it can contain private content.
- Avoid replacing validated text with a partial result when the API promises an atomic decode.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [encoding_rs incremental decoder](https://docs.rs/encoding_rs/latest/encoding_rs/struct.Decoder.html)
- [Rust String::from_utf8_lossy](https://doc.rust-lang.org/std/string/struct.String.html#method.from_utf8_lossy)
