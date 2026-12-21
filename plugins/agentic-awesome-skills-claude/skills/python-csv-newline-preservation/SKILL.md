---
name: python-csv-newline-preservation
description: Fix extra blank rows and altered multiline fields in Python CSV files. Verify Windows newline handling with raw bytes and parsed records.
category: data-ai
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, csv, windows, serialization, data-integrity]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Python CSV newline preservation

Give the `csv` parser and writer control of record boundaries. Test both the file bytes and the decoded field values when a CSV round trip must preserve embedded line endings.

## When to Use

- Windows exports display empty records between valid rows.
- A quoted multiline field changes after import and re-export.
- The same `csv` code behaves differently by operating system or after an I/O wrapper changes.

## Prerequisites

- The actual read and write call sites, including wrappers that open text streams.
- The expected encoding, CSV dialect and record terminator from the file contract.
- Python 3.11 or later and a writable scratch folder for the example. Use Windows for the writer failure.

## 1. Separate file bytes from parsed values

1. Reproduce the path with synthetic records containing a header, a quoted field with embedded CRLF, and an empty final field.
2. Inspect bytes with `Path.read_bytes()`. A `\r\r\n` sequence in an export expected to contain `\r\n` is evidence of an extra translation. A text-mode preview can hide the exact sequence.
3. Parse the file with the intended dialect. Record the row count, the number of fields in each row and the exact multiline field value.

## 2. Set newline handling at the stream boundary

- Open inputs with `path.open(encoding=encoding, newline="")` and pass the stream directly to `csv.reader` or `csv.DictReader`.
- Open outputs with `path.open("w", encoding=encoding, newline="")` and pass the stream to the CSV writer. Keep the existing dialect, or set its `lineterminator` to the published output contract.
- Use the same `newline=""` setting when a `TextIOWrapper` supplies the stream. Trace where callers open an already-open input so you can fix it before its first read.
- Parse complete logical records before applying per-field normalization required by the schema. Physical-line splitting and whole-file text replacement can alter quoted values.

## 3. Verify independently on both sides

- Read writer output as bytes and assert the agreed serialization for the fixture. Then parse it with newline translation disabled and compare the exact fields.
- Run the reader test on a known-good byte fixture. A writer and reader with matching mistakes can conceal a broken round trip.
- Run the writer regression on Windows, where default text output translates LF to CRLF. Also check downstream imports when the reader is part of another application.

## Example

[Preserve CRLF in a CSV round trip](references/preserve-crlf-in-a-csv-round-trip.md) shows the extra-CR writer failure, the reader-only normalization failure and the corrected file.

## Limitations

- The Windows writer failure requires an output stream that translates `\n` to `\r\n`. A POSIX run can pass that baseline.
- The fixture uses UTF-8 and the Excel dialect. Establish the contract for BOM handling, encoding, delimiters and quoting when the input differs.
- Existing malformed files may need regeneration or a source-specific repair. Preserve the original bytes for comparison.

## Safety and Side Effects

The example writes three synthetic files when run in all three modes. Keep them in a scratch folder. Validate fixes against a copy of existing data and compare record counts and field values before replacing any export.

## Related Skills and Documentation

- [CSV manual export](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/csv-manual-export/SKILL.md) for export formats and quoting.
- [Python csv file handling](https://docs.python.org/3.11/library/csv.html#id3) for newline behavior at the CSV boundary.
- [Python open](https://docs.python.org/3.11/library/functions.html#open) for input and output newline translation.
