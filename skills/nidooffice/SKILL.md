---
name: nidooffice
description: "Create, read, audit, convert and edit local DOCX, XLSX, PPTX and PDF files via NidoOffice CLI and MCP without cloud uploads."
category: productivity
risk: critical
source: self
source_type: self
date_added: "2026-12-15"
author: stevedat
tags: [office, docx, xlsx, pptx, pdf, mcp, local-first, spreadsheets, presentations]
license: MIT
license_source: "LICENSE"
---

# NidoOffice Local Document Automation

## Overview

NidoOffice provides a local-first headless CLI (`nidooffice`) and a 33-tool Model Context Protocol (MCP) server (`nidooffice mcp`) for creating, inspecting, converting, auditing, rendering and applying byte-preserving structured edits to `.docx`, `.xlsx`, `.pptx`, `.pdf`, `.md`, `.html` and `.csv` files directly on disk.

Unlike cloud-only document APIs or naive XML re-serializers that break existing Microsoft Office formatting, NidoOffice operates locally with its own document engines, a native Rust spreadsheet calculator (`xlsx-sidecar`), PDF rendering/compression, and a slide geometry layout auditor.

## When to Use

- Use when the user asks to create, read, convert, merge, audit, render or structurally edit real `.docx`, `.xlsx`, `.pptx` or `.pdf` files locally.
- Use when preserving untouched tables, headers, footers, styles, formulas or slide masters during round-trip Microsoft Office edits matters.
- Use a plain text editor instead when working only on source code or simple Markdown files that do not require Office conversion or layout rendering.

## Prerequisites

- **NidoOffice** installed locally (free Standard Edition for macOS, Windows and Linux from [nidooffice-releases](https://github.com/stevedat/nidooffice-releases/releases/latest)).
- Verify CLI availability with `nidooffice --version` (or register the MCP server with `nidooffice mcp install <agent|all>`).
- **Network / offline behaviour:** All document read, edit, convert, merge, audit, render and PDF tools run 100% locally with no account or network access. Only the optional `search`, `image` and `media` commands/tools contact an external provider configured by the user.

## How It Works

### 1. Inspect before editing

Read document metadata or structure first (`info`, `docs_read`, `sheet_read`, `slides_read`, `pdf_read`) rather than overwriting a file blindly. When using the CLI directly, always pass `--json` for machine-readable output.

### 2. Fetch the op schema and apply atomic batches

Before writing edit operations, consult `guide` (`docs`, `sheets`, or `slides`) or read the `nidooffice://guide/<domain>` MCP resource. Apply structured edits with `docs_apply`, `sheet_apply` or `slides_apply` (atomic by default; use `--dry-run` when validating risky edits).

For multi-slide presentations, follow the staged pipeline:
1. `deck_start` (outline + style sheet)
2. `deck_page` (one checked slide spec per page)
3. `deck_build` (compile `.pptx`)
4. `slides_audit` + `slides_render` (inspect geometry issues and visual PNGs)
5. `deck_replace` / `slides_replace` (fix any overflowing or misaligned slide)

### 3. Verify output visually and structurally

Run the matching consistency checker (`docs_check`, `sheet_check`, `slides_audit`) and render PNG previews (`render` or `slides_render`) to verify layout before reporting completion.

## Examples

Illustrative CLI & MCP workflow for inspecting an Excel workbook, checking formula integrity, and exporting a PDF:

```bash
# Check CLI availability and inspect workbook structure
nidooffice info ./quarterly-report.xlsx --json
nidooffice sheet read ./quarterly-report.xlsx --sheet Summary --range A1:F20 --json

# Check for formula errors, broken references, or ### column overflow
nidooffice sheet check ./quarterly-report.xlsx --json

# Export and visually render pages for verification
nidooffice convert ./quarterly-report.xlsx --to pdf --out ./quarterly-report.pdf --json
nidooffice render ./quarterly-report.pdf --out ./preview-pngs --scale 2 --json
```

Registering the 33-tool MCP server in Claude Code or Cursor:

```bash
# One-command automatic registration
nidooffice mcp install claude-code
nidooffice mcp install cursor

# Or manual Claude Code stdio registration
claude mcp add --transport stdio nidooffice -- nidooffice mcp
```

```text
User request: Update Q4 revenue figures in quarterly-report.xlsx without breaking charts or formulas, verify there are no formula errors, and render a preview.
Inputs: ./quarterly-report.xlsx and the updated Q4 numbers.
Expected result (illustrative): Updated workbook written cleanly via sheet_apply, zero errors reported by sheet_check, and rendered PNG previews confirming clean layout.
```

## Limitations

- Requires the NidoOffice desktop application (proprietary freeware Standard Edition) to be installed on the machine; this skill does not bundle the NidoOffice binary.
- A file currently open in a NidoOffice GUI tab is protected from overwriting unless `force` is explicitly set.
- `open` and `selection` MCP tools are available on `stdio` transport only (not remote Streamable HTTP).
- `pdf_read` reads text layers only; scanned image-only PDFs require OCR conversion (`convert --to docx`).

## Safety and side effects

- **Risk level (`critical`):** Apply, create, convert, merge and compress tools write or modify local files on the user's filesystem. Always confirm destructive overwrites (`--force`) and prefer writing to a new `--out` path when the user wants to keep the original untouched.
- **Data residency:** Local document tools process files strictly on-device. Do not invoke `search`, `image` or `media` on confidential documents unless the user explicitly requested external provider processing.

## Sources and related skills

- Official website & MCP documentation: https://office.nido-holdings.com/ai-mcp
- MCP launcher & tool reference repository (MIT): https://github.com/stevedat/nidooffice-mcp
- Official desktop releases (macOS, Windows, Linux): https://github.com/stevedat/nidooffice-releases
