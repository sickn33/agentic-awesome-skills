---
name: geopackage-feature-geometry-registration-audit
description: "Check that feature table geometry columns, declared SQL types, dimension flags and metadata SRS agree."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [geopackage, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# GeoPackage Feature Geometry Registration Audit

## Overview

Check that feature table geometry columns, declared SQL types, dimension flags and metadata SRS agree. Interpret findings within the stated evidence profile.

## When to Use

- Use when an exported vector layer becomes unreadable because its metadata points to the wrong geometry declaration.
- Choose `geopackage-geometry-envelope-audit` if the column is registered and the question concerns a single geometry header.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply feature_tables with table, srs and typed_columns map plus registrations with table, column, geometry_type, srs, z and m.

### 2. Evaluate the records

Match each registration to the captured feature table and column. Check one geometry column per feature table and compare the column type and SRS against the independent declarations.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because an exported vector layer becomes unreadable because its metadata points to the wrong geometry declaration.

Registration SRS 3857 with contents SRS 4326 yields geometry_contents_srs_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Uses core feature projections. It does not walk feature rows, verify WKB type assignments or check geometry validity.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 geometry columns](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
