---
name: python-argparse-forwarded-options
description: Fix Python argparse wrappers that consume options meant for a child command. Verify option ownership and preserve the forwarded argument vector.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, argparse, cli, subprocess, compatibility]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Python argparse forwarded options

Make it clear which arguments belong to a wrapper and which go to the command it invokes. `parse_known_args()` can consume an unrecognized long option when its spelling matches a recognized option's prefix.

## When to Use

- A Python wrapper drops a child flag or uses its value for a wrapper setting.
- Adding a wrapper option changes the behavior of an existing pass-through command.
- The wrapper and the child accept some of the same option names.

## Prerequisites

- The wrapper parser, its documented invocation pattern, and the child command's argument contract.
- One failing argument vector represented as a list of strings, with sensitive values replaced.
- Python 3.11 or later for the fixture. It uses the standard library.

## 1. Trace ownership of tokens

1. Capture the argument list at the parser entry point and immediately before child invocation. Check the returned namespace and remainder from `parse_known_args()`.
2. Compare the child's flags to wrapper long options, aliases and positional arguments. Test exact collisions and cases where a child's shorter option is a prefix of a wrapper option.
3. Check which users or scripts rely on wrapper abbreviations. An interface change can break them even when the new parser fixes forwarding.

## 2. Apply the boundary that matches the CLI

- For an existing partial-parsing interface, set `allow_abbrev=False` on the parser that sees forwarded options. Keep the remainder as a list and assign exact wrapper names deliberately.
- When names overlap, use a documented standalone `--` separator. Split the vector at its first separator, parse only the wrapper portion and forward the complete tail.
- Exact wrapper options, their values and positional arguments can still consume tokens in partial parsing. Use the separator when the wrapper cannot reliably tell which parser owns a token.
- Preserve argument order, empty strings, whitespace and any later separators. Pass the executable and forwarded values as a list to the subprocess call for a native executable.

## 3. Verify wrapper settings and the child vector

- Assert the wrapper settings and exact child argument list for both the regression case and a known wrapper-only invocation.
- Verify equal option names with different values on both sides of the separator. Include an empty string and a space-containing argument.
- If CLI compatibility matters, test the actual documented invocations in which callers used wrapper abbreviations, help flags or an explicit separator.

## Example

[Keep child flags and values intact](references/preserve-the-forwarded-argv.md) demonstrates a partial-parse collision and two fixes. The fixture compares argument lists without starting a child process.

## Limitations

- `allow_abbrev=False` addresses long-option abbreviations. Parser choices such as aliases, short-option syntax, positional counts and subparsers need their own cases.
- This example starts from Python strings after the calling shell has parsed the command line. Native argument conversion, batch files and platform-specific quoting need integration tests.
- A separator changes the CLI contract when it does not already exist. Plan compatibility for callers before requiring it.

## Safety and Side Effects

Use synthetic argument lists and avoid logging real arguments that may contain credentials. The example performs in-memory parsing. Run any integration check against a known local child command with test inputs.

## Related Skills and Documentation

- [Python patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/python-patterns/SKILL.md) for general Python implementation choices.
- [Python argparse partial parsing](https://docs.python.org/3.11/library/argparse.html#partial-parsing) for prefix matching in `parse_known_args()`.
- [Python subprocess arguments](https://docs.python.org/3.11/library/subprocess.html#frequently-used-arguments) for launching a child with an argument sequence.
