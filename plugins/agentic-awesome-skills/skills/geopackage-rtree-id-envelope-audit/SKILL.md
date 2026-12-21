---
name: geopackage-rtree-id-envelope-audit
description: "Compare saved RTree rows with independently captured feature IDs and outward-compatible XY bounds."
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

# GeoPackage RTree ID and Envelope Audit

## Overview

Compare saved RTree rows with independently captured feature IDs and outward-compatible XY bounds. Interpret findings within the stated evidence profile.

## When to Use

- Use when map panning misses known features after rebuilding an offline package's spatial index.
- Choose `geopackage-geometry-envelope-audit` if the source geometry bounds themselves are in doubt.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply features and index_rows entries with id and bounds [min_x,min_y,max_x,max_y]. A null feature bounds value represents an empty or null geometry.

### 2. Evaluate the records

Compare IDs of nonempty features with the captured index rows. Check whether indexed bounds enclose the corresponding reference envelope and allow outward rounding.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because map panning misses known features after rebuilding an offline package's spatial index.

An index bound of -0.9 that truncates an independently measured minimum of -1 yields spatial_index_envelope_inward. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Requires the full selected table's paired capture. Does not run RTree triggers, test performance or reproduce SQLite's float rounding policy.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 RTree extension](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
