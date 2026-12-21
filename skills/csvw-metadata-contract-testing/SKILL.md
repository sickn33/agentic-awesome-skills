---
name: csvw-metadata-contract-testing
description: "Check two saved CSVW-profile tables for required typed cells, duplicate primary keys and unmatched or ambiguous foreign keys."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [csvw, data-quality, tabular]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# CSVW Metadata Contract Testing

## Overview

Catch typed cell and key regressions before a tabular export is converted to RDF or passed downstream. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a CSV export with a declared metadata contract develops invalid typed values or foreign keys after an upstream change.
- Check the resulting RDF constraints with a separate SHACL fixture when the conversion is in scope.

## Prerequisites

Supply two local CSV strings and their reviewed projected CSVW 2015 column, datatype, null, primary-key and foreign-key metadata. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Read the explicit local tables and project the selected column metadata. Preserve column order, declared null tokens and CSV dialect assumptions.

### 2. Perform the task

Parse bounded rows. Compare typed values for uniqueness and references, so supported integer values with distinct lexical forms can still match.

### 3. Verify the result

Report table, row and column indexes for applicable findings. Review the converter's actual RDF output independently.

## Examples

An orders export references customer 3, but its accompanying customer export has only customer 2. The illustrative expected result is `foreign_key_match_count` with count zero. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- Profile uses one header row, comma delimiter, singly terminated records, doubled quotes, no trim, one null marker per column and only string, integer and boolean datatypes. Quoted multiline records and full CSVW dialect processing are outside scope.
- The tool accepts a projected schema with one single-column key per table and one single-column reference. It does not process JSON-LD contexts, schema discovery, RDF conversion or compound keys.
- The W3C CSVW 2015 recommendations define typed cells and key constraints. Exact headers and non-null single-column primary keys are fixture choices.

## Safety and side effects

Read the caller's local JSON capture only. No spreadsheet opening, formula evaluation, metadata discovery or network fetching occurs.

## Sources and related skills

- [W3C CSVW Metadata Vocabulary, Recommendation 17 December 2015](https://www.w3.org/TR/2015/REC-tabular-metadata-20151217/)
- [W3C Tabular Data Model, Recommendation 17 December 2015](https://www.w3.org/TR/2015/REC-tabular-data-model-20151217/)
- [data-engineer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/data-engineer/SKILL.md)
- [database-design](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/database-design/SKILL.md)
