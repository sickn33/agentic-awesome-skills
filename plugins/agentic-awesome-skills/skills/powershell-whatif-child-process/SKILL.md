---
name: powershell-whatif-child-process
description: "Fix PowerShell commands whose -WhatIf preview still writes through a child process. Gate child execution and verify preview and apply effects."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [powershell, dry-run, native-process, tooling]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e2ac1f04d1c9a1b04d5e1b4ffa33ed82069636f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3149. Code and third-party material have separate terms."
---

# Preserve PowerShell WhatIf Across Child Processes

## Overview

Make an advanced function's preview describe changes without starting child commands that can apply them. Verify resulting files or state when a native tool or a separate PowerShell process is involved.

## When to Use

- A function prints a WhatIf message but a report, config file, or other artifact still changes.
- A script spins up `pwsh`, an executable, or a separate session from a command that supports `-WhatIf`.
- A wrapper must pass a tool-specific plan or preview flag without allowing implicit apply.

## Find the writes and their owners

1. Follow the normal command from its advanced function to each write, including native processes, other modules, and helper calls. `SupportsShouldProcess` exposes the common parameters. A direct mutation still needs to honor the return of `ShouldProcess`.
2. Treat a new process as its own execution scope. A child `pwsh` does not inherit the calling function's `-WhatIf`. In a tool that supports planning, inspect the tool's own planning contract before assuming it has no writes.
3. Place `$PSCmdlet.ShouldProcess(target, operation)` at the boundary for each distinct apply operation. Identify the actual output or resource in the target. For a child that only applies, call it only when the gate returns true.

## Handle preview and apply

- Perform read-only input validation before the gate when it makes the preview accurate. Keep any setup that creates files, starts the writer, or transmits data within the matching authorization boundary.
- If the child must run for a preview, explicitly pass its documented preview argument and verify that behavior. If it cannot safely plan, preview from the parent and skip the child.
- Apply the same per-target gate for `-Confirm`. Report when work is skipped and propagate failures from a child that was actually launched. Capture its exit code immediately after the native invocation.

## Examples

Run the [PowerShell process-boundary fixture](references/verify-whatif-process-boundary.md). It proves how a parent can print a preview while its child still changes a file, then checks the parent and child outputs with the corrected gate.

## Limitations

- The fixture covers a synchronous local `pwsh` child and ordinary file outputs. Jobs, remoting, other executables, transactional updates, and tools whose preview writes metadata need their own verification.
- A preview message is evidence of what was announced. Verify that target contents, new files, or external records reflect the intended behavior.

## Safety and side effects

Reproduce write behavior in a disposable directory. Apply changes to real files or services only within the requested scope. A child's plan mode might still create logs, locks, or other artifacts.

## Sources and related skills

- [Microsoft's guide to ShouldProcess](https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-shouldprocess)
- [PowerShell preference variables and scope](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_preference_variables#whatifpreference)
- [PowerShell Windows](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/powershell-windows/SKILL.md) covers broader Windows shell behavior and native exit handling.
