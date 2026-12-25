---
name: powershell-process-argument-list
description: Preserve native argv when PowerShell launches a child process. Diagnose flattened Start-Process arguments and verify spaces, empty values, and embedded quotes.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [powershell, windows, process, argv, dotnet, automation]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e2ac1f04d1c9a1b04d5e1b4ffa33ed82069636f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3149. Code and third-party material have separate terms."
---

# PowerShell native process argument lists

Passing an array to `Start-Process -ArgumentList` still constructs one command-line string. The child process may split spaces, strip quotes, or lose empty arguments. Check what the child actually received before adjusting escape sequences.

## When to Use

- A Windows child process works with simple values and fails when a filename contains spaces.
- An empty argument or an embedded quote disappears after `Start-Process`.
- A script needs separate process options and a reliably constructed argument list for a native executable.

## Prerequisites

Record the PowerShell version, exact executable, and invocation mechanism. Know the child's argument parser. Use a local argv probe and synthetic values for diagnostics. A printed command line does not reveal argument boundaries.

## 1. Trace which component constructs argv

- Identify whether the script uses direct native invocation, `Start-Process`, a `.NET` process, or a command interpreter. Shells, batch wrappers, and custom executable parsers introduce their own rules.
- For direct native invocation, inspect the active `$PSNativeCommandArgumentPassing` setting and command type. `Start-Process` has its own string-joining behavior.
- Confirm the count, order, and contents of synthetic arguments in a probe or child-side test mode. Include an explicitly empty value and cases where the same characters could represent several separate arguments.

## 2. Launch using the required process interface

- Prefer direct invocation when its supported argument semantics and process options match the task. Pass individual values using PowerShell argument splatting and verify the actual native parser on supported versions.
- For PowerShell 7 with `.NET` process options, use `ProcessStartInfo.ArgumentList.Add()` once per argument. Set `FileName` to the known executable independently and set `UseShellExecute` as required. Keep `Arguments` empty when using `ArgumentList`.
- Treat the executable's option parser as a separate boundary. Check how it recognizes option markers for values beginning with `-`, and keep shell evaluation out of paths that need direct argv semantics.
- Preserve timeout, exit-code, working-directory, and output-capture behavior when replacing a launch mechanism.

## 3. Verify argument and process behavior

- Compare the child's JSON array to an expected list. Cover spaces, empty entries, embedded quotes, path separators, and the real application's edge cases.
- Check normal and nonzero exits. If both streams are redirected, drain them concurrently or use bounded output so one filled pipe cannot prevent exit.
- Confirm behavior with the real tool when it uses a wrapper or nonstandard parser. Document the versions and limits you exercised.

## Example

Run [observe the child's argv](references/observe-argv-with-a-native-child.md) to reproduce joined values and verify unchanged argument boundaries with a Python child.

## Limitations

- The example uses PowerShell 7 and CPython on Windows. Windows PowerShell 5.1 and executables that interpret their command line differently need independent validation.
- Explicit argument separation does not validate filenames or executable-specific option contents.

## Safety and Side Effects

Run only the intended executable with synthetic arguments in the scratch fixture. Keep secrets out of process arguments and command logs. The fixture starts a hidden local child and prints only its synthetic argv.

## Related Skills and Documentation

- [PowerShell Start-Process](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-process?view=powershell-7.6)
- [ProcessStartInfo.ArgumentList](https://learn.microsoft.com/en-us/dotnet/api/system.diagnostics.processstartinfo.argumentlist)
- [PowerShell native argument parsing](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_parsing?view=powershell-7.6)
- [PowerShell Windows](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/powershell-windows/SKILL.md)
