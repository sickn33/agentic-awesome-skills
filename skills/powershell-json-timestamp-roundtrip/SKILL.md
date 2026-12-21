---
name: powershell-json-timestamp-roundtrip
description: Preserve timestamp strings in PowerShell JSON round trips. Choose ConvertFrom-Json DateKind explicitly and verify offsets, precision, and string types.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [powershell, json, timestamps, datetime, windows]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e2ac1f04d1c9a1b04d5e1b4ffa33ed82069636f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3149. Code and third-party material have separate terms."
---

# PowerShell JSON timestamp round trips

`ConvertFrom-Json` can convert a timestamp-shaped JSON string to a date object. Re-serializing a date object can change the original spelling or offset. Choose whether the caller needs an exact string, a typed timestamp, or a timezone conversion before parsing a payload.

## When to Use

- A PowerShell script reads and rewrites JSON and timestamp strings change unexpectedly.
- Parsed objects have date types where a downstream API expects strings.
- A report or configuration editor must preserve timestamp offsets and fractional seconds while changing unrelated fields.

## Prerequisites

Identify the PowerShell version, the input representation, and the consumer's schema. `ConvertFrom-Json -DateKind` requires PowerShell 7.5 or later. Use synthetic strings containing offsets and fractional seconds to verify the conversion actually used.

## 1. Trace parse and serialization choices

- Inspect the type and value immediately after parsing. Compare the serialized string independently from any display produced by the PowerShell formatter.
- Distinguish preservation of the original text from preservation of the same instant. Two strings can represent the same instant yet differ in a transport field, snapshot, or textual comparison.
- Identify nested timestamp fields as well as the top-level property. Check which components parse the JSON before PowerShell sees it.

## 2. Preserve or interpret timestamps deliberately

- Use `ConvertFrom-Json -DateKind String` when the payload's timestamp text is part of the contract. Use `-AsHashtable` when dictionary semantics suit the rest of the transformation.
- When a field needs time arithmetic, parse that field using an explicit format and zone policy. Preserve the original text separately when downstream callers need both forms.
- Control `ConvertTo-Json` depth for nested data and test the serialized result. If the consumer requires byte-for-byte preservation, retain the original payload bytes and use a representation appropriate to that requirement.

## 3. Verify string values through the complete path

- Include a nonlocal offset, fractional seconds, a UTC spelling, and a nested timestamp. Compare exact string values after the round trip and confirm ordinary numeric and boolean fields keep their types.
- Run on each supported host version or use a parser with explicit string preservation when the supported PowerShell version lacks `DateKind`.
- Treat derived time displays and external format validation as separate tests where the application requires them.

## Example

Run the [timestamp type and text comparison](references/preserve-offset-and-fraction.md). It shows the default parser returning date objects and verifies a string-preserving round trip with the original offset and fractions.

## Limitations

- The fixture covers PowerShell 7.6 and two timestamp strings. It does not verify arbitrary JSON lexical fidelity, duplicate properties, signed bodies, or other host versions.
- Keeping strings does not validate that they are acceptable calendar values for the receiving API.

## Safety and Side Effects

Use synthetic records for comparisons. Keep production payloads out of logs. The fixture works in memory and performs no external writes.

## Related Skills and Documentation

- [PowerShell ConvertFrom-Json DateKind](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertfrom-json?view=powershell-7.6#-datekind)
- [PowerShell ConvertTo-Json](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertto-json?view=powershell-7.6)
- [PowerShell Windows](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/powershell-windows/SKILL.md)
