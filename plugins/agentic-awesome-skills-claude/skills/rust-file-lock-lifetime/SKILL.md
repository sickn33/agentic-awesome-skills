---
name: rust-file-lock-lifetime
description: Keep a Rust file lock alive for the protected operation. Verify a competing process sees contention until the lock owner releases it.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, files, locking, windows, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8473c8cb559a530b2ce2455c5ebc232a44c2517f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2772. Code and third-party material have separate terms."
---

# Rust file lock lifetime

## When to Use

- A Rust helper calls `File::lock` successfully but another process obtains the same lock while the caller runs.
- An application needs to keep a file lock across a complete read or publication operation.
- A failure to lock must be distinguished from normal contention.

## Prerequisites

- Identify the file that coordinates access and where each participating caller opens it.
- Confirm that each participant uses a compatible locking API and the same file identity.
- Use Rust 1.89 or later for the standard-library locking APIs in the example.

## Workflow

1. **Trace the file handle lifetime.** A helper returning `()` can drop its only handle before the protected operation begins. Reproduce with an independently opened file in another local process.
2. **Retain the owning handle.** Return the open locked `File` or hold it in the scope that performs the protected work. Include duplicated or inherited handles in the lifetime analysis. For explicit early release, use `unlock` and propagate its error.
3. **Preserve the coordination file.** Use compatible open modes and a stable file identity for each participant. If a separate lock file protects an atomically replaced payload, keep that lock file stable while replacing the payload.
4. **Probe without blocking.** Use `try_lock` in the second process. Distinguish `WouldBlock` from any other I/O error. Test before the lock, during protection, and after release.
5. **Check the actual integration.** Verify the full mutation runs while the owner is held. Review platform behavior, cleanup on errors, and the application's wait or retry policy.

## Example

Run [Test the lock with another process](references/test-the-lock-with-another-process.md). The fixture reproduces a lock released at a helper boundary, then verifies contention while the correct owning handle remains live.

## Limitations

- File-lock interaction with ordinary reads and writes depends on the platform. Treat this as coordination among participating lockers.
- The fixture uses a single file on a local Windows filesystem. Network filesystems and alternative lock libraries need separate verification.
- Reacquiring with the same handle or a clone can have platform-specific behavior. Probe through independently opened handles.

## Safety and Side Effects

- Run the example in an empty scratch directory. It creates a new fixture lock file and starts its own local executable as a contender.
- Keep the existing access policy and lock-file identity when adapting the example.
- Check the lifetime on errors and returns before expanding a critical section.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [File::lock](https://doc.rust-lang.org/std/fs/struct.File.html#method.lock)
- [File::try_lock](https://doc.rust-lang.org/std/fs/struct.File.html#method.try_lock)
- [File::unlock](https://doc.rust-lang.org/std/fs/struct.File.html#method.unlock)
