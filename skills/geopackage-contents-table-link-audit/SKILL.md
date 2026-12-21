---
name: geopackage-contents-table-link-audit
description: "Compare registered feature, tile and attribute tables with an independent inventory of locally staged SQL relations."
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

# GeoPackage Contents Table Link Audit

## Overview

Compare registered feature, tile and attribute tables with an independent inventory of locally staged SQL relations. Interpret findings within the stated evidence profile.

## When to Use

- Use when a renamed table still appears in gpkg_contents and clients display a broken layer.
- Choose `geopackage-feature-geometry-registration-audit` if the feature table exists but its spatial column is misregistered.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply relations as the approved table and view names and contents as table and data_type entries. Capture both from the same immutable database snapshot.

### 2. Evaluate the records

Check distinct registrations and evaluate registered target names for the three core data types. Preserve unrecognized extension data types as unverified.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a renamed table still appears in gpkg_contents and clients display a broken layer.

A features entry naming a missing roads relation yields registered_relation_missing. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not open user databases, validate column schemas or interpret registered extension table semantics.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 contents](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
