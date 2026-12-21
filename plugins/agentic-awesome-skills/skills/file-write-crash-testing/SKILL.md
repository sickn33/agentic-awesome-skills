---
name: file-write-crash-testing
description: Test whether an interrupted state-file update leaves readable old or new data. Reproduce truncation and verify staged replacement in a child process.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [atomic-writes, fault-injection, python, windows, data-integrity]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/19ff6a011c79b2b7771027a0de7143f43f3705bf/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2821. Code and third-party material have separate terms."
---

# File write crash testing

Verify which complete version a fresh reader sees after an interrupted file update. Direct writes can truncate the last good state before the replacement is ready. A staged write moves the publication boundary to a single replacement operation.

## When to Use

- A JSON state, configuration, checkpoint or index file becomes unreadable after the writer process stops.
- You need to verify that a staged write preserves the existing state until replacement.
- A write-path review needs evidence of behavior at precise failure points.

## Prerequisites

- The writer and the reader that consumes the resulting file.
- The expected old and new records, target operating system and destination filesystem.
- A scratch directory on the relevant filesystem. The example uses the Python 3.11 standard library.

## 1. Define the publication boundary

1. Identify where the current write becomes visible to readers. In direct overwrite mode, opening in write mode can already destroy the prior contents.
2. Prepare distinct, valid record versions. Validate from the same reader path that a fresh process would use.
3. Add a deterministic fault point in a disposable test child immediately before publication and another immediately after it.

## 2. Stage and publish the replacement

- Create a unique temporary file in the destination directory and write the complete serialized record. Validate the record before it becomes visible.
- Flush user-space buffers, sync the temporary file when required, and close an open handle before replacement.
- Use a same-filesystem replacement primitive such as `os.replace()`. Check how the platform handles permissions, open readers, and any metadata that the new file must retain.
- Define the separate durability requirement for crashes of the operating system or storage. Verify platform-specific directory or metadata persistence when that is part of the contract.

## 3. Verify process interruption and recovery

- Stop the child at each known fault point and confirm the recorded exit code. Read and parse the destination independently.
- Expect the original record before replacement and the complete new record after replacement. Verify that an ordinary successful write also publishes the expected record.
- Inspect residual staging files and the application's recovery rule. Concurrent writers and automatic retries need separate coordination and tests.

## Example

[Interrupt a JSON state update on both sides of publication](references/interrupt-a-json-replacement.md) compares a truncated direct write with a pre-replacement interruption, a post-replacement interruption and ordinary completion.

## Limitations

- This fixture tests a single process abruptly terminating on a local filesystem, with deterministic pauses in the write path. System crashes, power loss, concurrent writers and network filesystems require independent verification.
- Replacement can change metadata and may fail depending on permissions or open handles. Treat successful replacement and successful persistence as separate observations.

## Safety and Side Effects

The fixture terminates only the child that it created and writes only synthetic files to fresh scratch directories. It retains evidence from each run, including an unpublished staging file. Use a disposable copy when introducing fault points.

## Related Skills and Documentation

- [Repository foundation](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/repo-foundation/SKILL.md) for application state and migration patterns.
- [Python os.replace](https://docs.python.org/3.11/library/os.html#os.replace) for same-filesystem replacement.
- [Python os.fsync](https://docs.python.org/3.11/library/os.html#os.fsync) for file synchronization and buffered writes.
