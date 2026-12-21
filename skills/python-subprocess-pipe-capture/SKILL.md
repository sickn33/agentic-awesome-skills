---
name: python-subprocess-pipe-capture
description: "Fix Python subprocess capture that stalls on full output pipes or loses diagnostics at a timeout. Drain both streams and reap the owned child."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [python, subprocess, processes, reliability]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Capture Python Subprocess Output Without Blocking Exit

## Overview

Separate the child process deadline from draining its stdout and stderr. Preserve diagnostic output while verifying whether the owned process exited.

## When to Use

- A Python wrapper hangs on `Popen.wait()` when a tool starts printing more output.
- Reading stdout to EOF before draining stderr stalls verbose commands.
- A `communicate(timeout=...)` handler returns while its child still runs or drops part of the output.

## Choose how to consume output

1. Confirm which streams are piped and who reads them. Pipes have finite capacity. A blocked writer cannot exit and a parent waiting for exit cannot drain it.
2. For one bounded subprocess call, prefer `subprocess.run` with captured output and an appropriate timeout. When the caller manages `Popen`, use `communicate()` to drain both pipes and wait for the child.
3. For large or unbounded streams, stream or direct each required output into an appropriate sink. Apply the chosen memory, disk, and output limits. `communicate()` buffers output in memory.

## Handle an owned child's timeout

- `Popen.communicate(timeout=...)` raises `TimeoutExpired` and can leave the child alive. Apply the termination policy for the process the caller started, then finish draining and verify its exit.
- Keep the final `communicate()` outputs when it is retried after a timeout. The earlier exception may expose partial diagnostics. Appending them to the final output can duplicate bytes.
- Report timeout, return code, and captured diagnostics separately. A timed-out job can have applied changes before it was stopped.
- Check who owns descendant processes and pipe handles. Terminating the direct child does not stop an entire process tree. A descendant holding a write end can delay EOF.

## Examples

Run [the output pipe fixture](references/verify-child-pipe-capture.md) to reproduce a bounded early-wait timeout, capture a successful burst from both streams, and retain diagnostics from a stopped child.

## Limitations

- The fixture uses direct child processes with bounded synthetic output. It does not implement process-tree ownership, streaming log retention, or a platform-specific graceful shutdown protocol.
- It does not guarantee what a tool wrote before termination can be rolled back or replayed.

## Safety and side effects

Run the demonstration in a scratch directory. Terminate only the child started and owned by the wrapper. Check command origin and arguments before using a real executable.

## Sources and related skills

- [Python subprocess Popen objects](https://docs.python.org/3.11/library/subprocess.html#popen-objects)
- [Python subprocess.run](https://docs.python.org/3.11/library/subprocess.html#subprocess.run)
- [Windows Agent Shell](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/windows-agent-shell/SKILL.md) covers other process and shell behavior on Windows.
