---
name: xlsx-formula-cache-verification
description: "Verify the cached results of XLSX formulas for readers that do not recalculate. Use when exported spreadsheets show stale values, zeros, or blanks."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [spreadsheet, xlsx, data, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# XLSX Formula Cache Verification

## Overview

Verify both the formula and the stored result in an XLSX export. A cell can contain the correct formula while a viewer, import job, or PDF conversion receives an old result or the writer's default zero. The workbook's recalculation request does not itself compute a result.

## When to Use

- Excel recalculates the expected total on open, while a downstream reader reports zero, blank, or an older value.
- The export is consumed by automation before spreadsheet formulas can be calculated.
- A workbook edit or save step may preserve formula text and clear or stale its cached result.

## Prerequisites

Identify the workbook-producing library, the consumer and whether it recalculates, and representative cells with expected results from the final inputs. The fixture uses Python 3.10 or later with XlsxWriter and openpyxl.

## How It Works

### 1. Inspect both views of the final file

Read the final artifact in formula mode to confirm the intended formulas. Read it again in stored-value mode, such as openpyxl `data_only=True`, to confirm the typed values available before recalculation. Read the same output after the last writer or postprocessor. If you inspect the worksheet XML, map the requested sheet through the workbook relationships and compare each cell's formula and value. A recalculation flag describes workbook behavior on open.

Compare cached values with independently known inputs. Test a nonzero result, a legitimate zero, and any blank, error, or text result that the consumer treats differently. Treat an absent cache as unknown when the actual result is required.

### 2. Provide values through the supported calculation path

If a spreadsheet engine is part of delivery, recalculate on a copy with an engine that supports the workbook's features. Save that calculated file and check the stored results after it closes. For a generated workbook with simple approved formulas, a supported writer may accept an explicit cached value. Compute it from the same final inputs without replacing the formula.

Trace any later save or formatting pass. Save order matters because a writer may remove cached values or preserve stale ones while updating formulas or inputs. Verify cached result types and keep real zero distinct from missing data.

### 3. Test the intended downstream path

Run the target consumer with a small synthetic workbook and independently verify the displayed or imported values. If only the writer and an offline reader were tested, report that scope. Volatile functions, cross-sheet and external dependencies, and dynamic array output need checks appropriate to their calculation engine.

## Examples

A generated report contains `=A2*B2` for 3 items at 14 units each. The formula text survives export, but a stored-value reader sees 0 in the default cache. The [worked workbook fixture](references/verify-xlsx-formula-cache.md) preserves both the formula and its expected result of 42, with a genuine zero control.

## Limitations

- A cached result is a snapshot. Its presence does not establish freshness or formula correctness.
- The fixture uses a fixed set of elementary arithmetic cells. It does not provide a spreadsheet formula evaluator or verify Excel, LibreOffice, or viewer-specific behavior.
- Changes to the workbook calculation mode, volatile functions, or external data require testing the product's own workflow.

## Safety and side effects

The fixture generates and reads a synthetic macro-free XLSX in memory. It requires no account, credentials, production workbook, or network. When inspecting supplied workbooks, preserve the original and leave workbook macros and external refreshes disabled.

## Sources and related skills

- [SpreadsheetML formula and stored values](https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/working-with-formulas)
- [XlsxWriter formula results](https://xlsxwriter.readthedocs.io/working_with_formulas.html#formula-results)
- [openpyxl workbook loading](https://openpyxl.readthedocs.io/en/stable/tutorial.html#loading-from-a-file)
- [Spreadsheet manual build](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/spreadsheet-manual-build/SKILL.md) covers broader workbook delivery.
