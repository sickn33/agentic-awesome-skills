---
name: rust-child-stdin-eof
description: Fix Rust child processes that wait for EOF after the parent takes ChildStdin. Close the owned write pipe and verify process exit and captured output.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-02"
tags: [rust, subprocess, stdin, pipes, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust child process stdin EOF

## When to Use

- A Rust parent writes a request to piped stdin and waits for an EOF-driven child to exit.
- Code calls `child.stdin.take()` to write through an owned handle or move it to a writer task.
- A child receives input but withholds its result until the pipe closes.

## Prerequisites

- Read the child's protocol and identify whether a request completes at EOF, a message delimiter, or a length boundary.
- Find where the parent takes, wraps, duplicates, or transfers the write handle.
- Use a local child that reads to EOF and an acknowledgement that lets the test identify when it starts reading.

## Workflow

1. **Identify the wait condition.** Confirm whether the child waits for EOF and which parent owns its stdin writer. When `Child` still owns the handle, `wait` and `wait_with_output` close it before waiting. Taking the handle transfers that responsibility.
2. **Expose the lifetime dependency.** Use a child that acknowledges startup and reads until EOF. While the extracted writer stays open, check status using `try_wait`. This status check leaves the input handle open.
3. **Close the writing side at the protocol boundary.** Finish sending the record and propagate write or flush errors. Drop the taken handle, including any buffering wrapper or writer task that owns it, before waiting for an EOF-dependent result.
4. **Collect the child's output.** If `Child` still manages stdout and stderr, `wait_with_output` collects the remaining piped bytes and the exit status. For pipelines with large simultaneous input and output, read and write concurrently according to the protocol and bound any in-memory capture.
5. **Verify the complete exchange.** Assert the request bytes the child processed, its output, and a successful exit. Cover early exit, broken pipes, and the application's timeout and cleanup path where applicable.

## Example

Run [Close a taken child pipe](references/close-a-taken-child-pipe.md). A synthetic worker sends an acknowledgement, reads to EOF, and reports the number of bytes received. It verifies both explicit closure of a taken writer and automatic closure while the writer remains in `Child`.

## Limitations

- The fixture sends a small request to a single child. Large bidirectional traffic, inherited handles, and grandchildren need separate checks.
- Interactive children can require the write side to stay open across requests. Follow their message framing before sending EOF.
- Capturing output with `wait_with_output` can allocate for the complete remaining output. Check size assumptions when adapting the example.

## Safety and Side Effects

- Compile the example in a scratch directory. It runs only its own local executable as the child.
- Keep control of spawned children and collect their exit status. Use the application's existing timeout and process cleanup behavior for long-running commands.
- Restrict the test's input to synthetic data. Child output can otherwise include copied request contents.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [Child::wait](https://doc.rust-lang.org/std/process/struct.Child.html#method.wait)
- [Child::try_wait](https://doc.rust-lang.org/std/process/struct.Child.html#method.try_wait)
- [Child::wait_with_output](https://doc.rust-lang.org/std/process/struct.Child.html#method.wait_with_output)
