---
name: partspec
description: "Find, generate, verify, and place mechanical and electronic CAD STEP models via the PartSpec MCP server or REST API for build123d, CadQuery, FreeCAD, and SolidCraft."
category: development
risk: safe
source: https://github.com/rrrrrremy/partspec-mcp/tree/4503ce68102fe214cdcc267b4d4e42e1fa4032a9
source_repo: rrrrrremy/partspec-mcp
source_type: community
license: MIT
license_source: https://github.com/rrrrrremy/partspec-mcp/blob/4503ce68102fe214cdcc267b4d4e42e1fa4032a9/LICENSE
license_attribution: "Adapted for AAS from rrrrrremy/partspec-mcp (skills/partspec/SKILL.md) at 4503ce68102fe214cdcc267b4d4e42e1fa4032a9; MIT license retained in LICENSE."
date_added: "2026-12-20"
author: rrrrrremy
tags: [cad, step, mcp, build123d, cadquery, freecad, solidcraft, hardware]
---

# PartSpec CAD catalog and parametric generators

As of 2026-12-20 (author-reported): PartSpec gives CAD agents login-free access to 13,635 STEP models and 80 on-demand parametric OpenCASCADE generators. By verification tier, the catalog contains 1,366 `standard_parametric` parts, 53 `datasheet_verified` parts, and 12,216 `open_normalized` imports. Default search returns the 1,419 trusted parts (`standard_parametric` and `datasheet_verified`). Each part has a `part.json` with a canonical frame, mounting holes, mating faces, keep-out zones, FDM and CNC clearances, and an SPDX license. Studio 3D renders are served at `/api/parts/<id>/preview.png` when available.

PartSpec (`partspec.dev`, `mcp.partspec.dev/mcp`, `dev.partspec/partspec`) is a STEP catalog and parametric generator hub. It is unrelated to standalone CAD verifier tools that only check existing meshes or drawings.

## When to Use

- Designing mechanical or electromechanical assemblies in build123d, CadQuery, FreeCAD, or SolidCraft and needing real standard parts (screws, bearings, extrusions, pulleys, motors, connectors, boards).
- Checking canonical coordinate frames, mounting holes, mating datums, screw-to-hole or shaft-to-bore fits, and keep-out zones.
- Filtering CAD assets by SPDX license (such as `permissive_only=1`) before redistributing STEP files.
- Generating a custom standard part size on demand (for example ISO 4762 M5x35 or a 45x90 extrusion at 750 mm).
- **Gap in the catalog:** no existing skill resolves real purchased parts or ASME/ISO standard hardware — `blender-supreme` authors and renders geometry, the `ldraw-*` family is LEGO-specific, and no catalog skill performs parametric part lookup. This skill is that lookup layer.

## Connection

Streamable HTTP MCP, recommended: `https://mcp.partspec.dev/mcp`

```bash
claude mcp add --transport http partspec https://mcp.partspec.dev/mcp
codex mcp add partspec --url https://mcp.partspec.dev/mcp
```

Stdio bridges, for clients that need stdio:

- Node: `npx -y partspec-mcp`
- Python: `uvx partspec-mcp`

REST API, no authentication: `https://partspec.dev`. Start at `https://partspec.dev/llms.txt`, `https://partspec.dev/agent-prompt`, or `https://partspec.dev/openapi.json`. The human catalog browser is at `https://partspec.dev/catalog`.

## Workflow

1. Search first with `search_parts`, `GET /api/parts/search?q=...`, or `POST /api/parts/search/batch` for 1 to 20 queries in one call.
   - Use engineering designations such as `m3x10 shcs`, `608zz`, `2020 extrusion`, `nema 17`, or `wago 221`.
   - For commercial work without share-alike terms, pass `permissive_only: true`, or `?permissive_only=1` on REST. This keeps `CC0-1.0`, `MIT`, `Apache-2.0`, `BSD-3-Clause`, `BSD-2-Clause`, `ISC`, `Unlicense`, `0BSD`, and `CERN-OHL-P-2.0`.
   - Read `partial`, `low_confidence`, and `no_trusted_match`. When `no_trusted_match` is `true`, do not assume the fallback results match your part. Retry with `include_unverified: true`, which returns the `open_normalized` imports marked `trust: "unverified_import"`, generate a standard size, or report the gap with `request_missing_part`.
   - Use `fields=part_id,envelope.size_mm` on REST search to keep payloads small.
2. Fetch details in one round trip with `POST /api/parts/batch` (`{"ids": [...], "detail": "summary"}`, up to 50 IDs) or `GET /api/parts/<id>`. Send `If-None-Match` with a saved `ETag` to get `304 Not Modified`.
   - For compact Markdown docs on a part or generator, send `Accept: text/markdown` or `?format=md`, or fetch `/parts/<id>.md` and `/generators/<name>.md`.
3. Generate missing sizes with `list_parametric_generators` and `generate_standard_part`. Use this when the exact size is not stored, for example `iso4762_shcs` M5x35, `tslot_metric_profile` 45x90 at 750 mm, or `deep_groove_ball_bearing` 6201. The result is a `CC0-1.0` STEP file and a `part.json`.
4. Resolve a multi-part BOM with `bom` or `POST /api/bom`. Pass needs such as `["M3x10 SHCS x4", "608 bearing"]`. PartSpec checks screw-to-hole and shaft-to-bore fits and returns a placement datum for each part.
5. Place parts with `place_part`, `POST /api/place`, or `POST /api/place/batch` (1 to 50 placements in one call). Read `frame.origin_definition` and `datums` first. Send `part_id`, `datum`, `target` with `point` and `axis`, and `language` set to `build123d`, `cadquery`, `freecad`, or `solidcraft`. The response holds the 4x4 transform and runnable code.
6. Download with `download_part` or `/api/parts/<id>/step?detail=envelope|full`. Use `envelope` for layout. Use `full` for mating checks, final renders, and manufacturing exports. Follow HTTP 302 redirects, for example with `curl -L`. Read `/api/parts/<id>/license` before you redistribute a STEP file that is not `CC0-1.0`.

## Examples

```text
User request: Source four M3x10 socket head cap screws and a 608 bearing, check fit, and generate CadQuery placement code.
Inputs: Needs list ["M3x10 SHCS x4", "608 bearing"], target CAD framework "cadquery".
Expected result: BOM response with verified part IDs, SPDX license tags, fit-check notes, mounting datums, and runnable CadQuery transform code (plus envelope/full STEP download URLs).
```

## Limitations

- Requires network access to `https://mcp.partspec.dev/mcp` or `https://partspec.dev`.
- New parametric builds have a separate, lower per-client rate limit; on HTTP 429 wait for `Retry-After` seconds.
- Catalog parts marked `open_normalized` (`trust: "unverified_import"`) are community imports rather than `datasheet_verified` or `standard_parametric`; verify dimensions before manufacturing.

## Safety and side effects

- Read-only catalog search, metadata fetch, fit checks, and placement calculation require no account, API key, or local secret.
- `generate_standard_part` triggers server-side parametric generation; `request_missing_part` logs a missing-part query to the public Supplier Demand Radar (do not include private project details or credentials).
- Send the header `X-PartSpec-No-Log: 1` or query parameter `log=0` on test requests so they are excluded from demand and traffic reports.
