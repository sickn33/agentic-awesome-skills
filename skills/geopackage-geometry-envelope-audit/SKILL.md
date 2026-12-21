---
name: geopackage-geometry-envelope-audit
description: "Check the bounded GeoPackageBinary standard geometry header, SRS and envelope bounds from captured bytes."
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

# GeoPackage Geometry Envelope Audit

## Overview

Check the bounded GeoPackageBinary standard geometry header, SRS and envelope bounds from captured bytes. Interpret findings within the stated evidence profile.

## When to Use

- Use when a feature's extent or header fails to match its declared SRS after export.
- Choose `geopackage-rtree-id-envelope-audit` if the stored geometry looks correct but an index lookup misses the feature.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply blob_hex for one complete small geometry and expected_srs from its captured geometry column. The standard binary header determines byte order and envelope shape.

### 2. Evaluate the records

Read the flag bits before unpacking. Check header SRS, envelope pair order and empty-state restrictions. Confirm the supported WKB prefix is present.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a feature's extent or header fails to match its declared SRS after export.

A geometry marked empty while retaining an XY envelope yields empty_geometry_has_envelope. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Does not parse arbitrary Well-Known Binary geometry or compare its computed spatial extent. Extended binary is outside this profile.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 standard binary geometry](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
