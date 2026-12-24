---
name: geopackage-tile-matrix-set-extent-audit
description: "Recompute GeoPackage tile matrix extents from matrix dimensions, tile dimensions and projected pixel sizes."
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

# GeoPackage Tile Matrix Set Extent Audit

## Overview

Recompute GeoPackage tile matrix extents from matrix dimensions, tile dimensions and projected pixel sizes. Interpret findings within the stated evidence profile.

## When to Use

- Use when one zoom level covers a different map area than its declared matrix set.
- Choose `geopackage-tile-coordinate-range-audit` if you need to detect duplicate tiles or out-of-range row and column values.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply min_x, min_y, max_x, max_y and levels with zoom, width, height, tile_width, tile_height, pixel_x and pixel_y. Express envelope and pixel units using the same exact integer scale.

### 2. Evaluate the records

Compute independent X and Y products for each zoom and compare against the same declared tile matrix set extent.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because one zoom level covers a different map area than its declared matrix set.

A three-row matrix of 128 pixels with pixel_y 1 requires extent 384. Two rows yield tile_matrix_extent_disagrees. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Only exact integer-scaled captures are supported. It does not judge approximate float tolerances, CRS transforms or tile coverage.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [OGC GeoPackage 1.4.0 tile matrix set](https://www.geopackage.org/spec140/)
- [geospatial-python](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geospatial-python/SKILL.md)
- [geoparquet-metadata-validation](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/geoparquet-metadata-validation/SKILL.md)
- [sqlite-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/sqlite-development/SKILL.md)
