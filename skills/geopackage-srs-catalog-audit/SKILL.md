---
name: geopackage-srs-catalog-audit
description: "Check required spatial reference rows, authority IDs and all SRS references in the selected GeoPackage capture."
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

# GeoPackage SRS Catalogue Audit

## Overview

Check required spatial reference rows, authority IDs and all SRS references in the selected GeoPackage capture. Interpret findings within the stated evidence profile.

## When to Use

- Use when a staged layer references an absent CRS or a WGS 84 row was lost during conversion.
- Choose `geopackage-feature-geometry-registration-audit` if the CRS exists but geometry column type or dimension flags disagree.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply catalog entries with id, organization, external_id and definition plus used_ids from selected declarations. Keep nulls outside this supplied list.

### 2. Evaluate the records

Check required rows -1, 0 and 4326. Compare the specified undefined rows and 4326 authority columns. Resolve every supplied used ID.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a staged layer references an absent CRS or a WGS 84 row was lost during conversion.

A layer using 3857 with no such catalogue row yields required_srs_missing. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- This verifies catalog identity evidence. It does not parse WKT, verify the WGS 84 definition or infer coordinate order.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 spatial reference system](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
