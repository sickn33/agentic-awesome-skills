---
name: powershell-native-exit-propagation
description: Fix PowerShell CI wrappers that hide a failed native command after logging or post-processing. Preserve its exit code and verify the caller result.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [powershell, windows, ci, native-commands, exit-codes]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e2ac1f04d1c9a1b04d5e1b4ffa33ed82069636f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3149. Code and third-party material have separate terms."
---

# PowerShell native exit propagation

Preserve the primary native command's exit code through logging and reporting. `$LASTEXITCODE` can change when a later executable runs, and cmdlet exceptions follow PowerShell error semantics.

## When to Use

- A native test or build reports a failure while the surrounding PowerShell CI step succeeds.
- A script logs with `Tee-Object` and then runs another executable to prepare a report.
- A script must make its outcome observable to a caller running `pwsh -File`.

## Prerequisites

- The original CI or command-line entry point and the PowerShell version that runs it.
- The primary executable's documented exit codes, including any expected nonzero results.
- A local reproduction with a known exit status. The fixture uses PowerShell 7.4 or later.

## 1. Trace the result that the caller receives

1. Identify the primary native command and each later executable or script that can change `$LASTEXITCODE`.
2. Run the wrapper from a parent process and record its exit code along with the primary command's exit code. Inspect the complete command and any log pipeline.
3. Check `$PSNativeCommandUseErrorActionPreference` and `$ErrorActionPreference` in the wrapper scope. With native exit error promotion enabled, a terminating error can divert control into `catch` before the next statement.

## 2. Preserve the status and apply the contract

- Capture `$LASTEXITCODE` immediately after the primary native command or a pipeline that processes its output with cmdlets such as `Tee-Object`. A second native program in the pipeline can replace that status. When native post-processing is required, capture the primary status before starting it or collect each process's exit status independently.
- Map tool-specific result codes according to the caller's contract. If post-processing is also mandatory, define how to report its failure when the main command succeeds.
- At the script entry point, return the selected process status explicitly with `exit $code`. In reusable functions, return or throw through the function's interface and let the entry point choose the process status.
- Handle logging and cleanup exceptions through the script's error path so a failed write cannot masquerade as a successful run.

## 3. Verify both failure and success

- Reproduce a nonzero primary result followed by a successful helper and assert that the parent process sees the expected failure.
- Test the primary success path and any intentionally allowed nonzero statuses.
- Verify log contents separately from the exit status. If the wrapper uploads or consumes a report, check that behavior with the same status path.

## Example

[Preserve a primary failure through a reporting step](references/verify-native-exit-through-logging.md) uses two real child processes and compares the wrapper's return code before and after the fix.

## Limitations

- The fixture logs synthetic stdout and uses explicit exit-code handling. Exercise stderr handling, native error promotion, streams from concurrent jobs and host-specific CI behavior separately.
- A tool's documented exit codes determine its domain result. Normalize statuses only where that interpretation belongs.

## Safety and Side Effects

The example starts local PowerShell processes and writes scripts and a log to an isolated scratch directory. Use synthetic inputs when a real log could contain sensitive data.

## Related Skills and Documentation

- [PowerShell Windows patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/powershell-windows/SKILL.md) for general error handling and Windows scripting.
- [PowerShell automatic variables](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables?view=powershell-7.6#lastexitcode) for native command and script exit status.
- [PowerShell preference variables](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_preference_variables?view=powershell-7.6#psnativecommanduseerroractionpreference) for native exit error promotion.
