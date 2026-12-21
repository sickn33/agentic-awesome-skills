---
name: geopackage-tile-coordinate-range-audit
description: "Check tile row and column ranges and coordinate uniqueness for a staged offline raster pyramid."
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

# GeoPackage Tile Coordinate Range Audit

## Overview

Check tile row and column ranges and coordinate uniqueness for a staged offline raster pyramid. Interpret findings within the stated evidence profile.

## When to Use

- Use when a raster tile exporter mixes zoom dimensions or uses one-based tile addresses.
- Choose `geopackage-tile-matrix-set-extent-audit` if the coordinates are in range but the zoom levels cover different areas.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply matrices with zoom, width and height and tiles with zoom, column and row from one table.

### 2. Evaluate the records

Resolve each occupied zoom against declared dimensions and enforce zero-based exclusive bounds. Check whether any tile coordinate is repeated.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a raster tile exporter mixes zoom dimensions or uses one-based tile addresses.

For a matrix height of three, row 3 yields tile_coordinate_out_of_bounds. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Valid sparse coverage is accepted. Does not read image blobs or check whether every potential tile is present.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 tile coordinates](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
