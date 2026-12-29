---
name: porelab-inci-checker
description: "Parse skincare, SPF, makeup, and haircare INCI ingredient lists offline against 912 canonical rules for comedogenic, Malassezia, pregnancy, and barrier-irritant heuristics."
category: health
technologies: [nodejs, mcp, javascript, go]
risk: none
source: self
source_type: self
date_added: "2026-12-29"
author: victorjones2027
tags: [skincare, inci, comedogenic, fungal-acne, malassezia, cosmetics, mcp]
---

# PoreLab INCI Checker

## Overview

Offline cosmetic INCI ingredient parser and heuristic screener backed by **912 canonical INCI rules** (863 aliases) and FDA/EU **1%-line positional weighting**. Returns four independent risk scores (comedogenic 0-5, *Malassezia* / fungal-acne, pregnancy cautions, and barrier irritants) with zero runtime network calls and zero external npm dependencies.

## When to Use

- User pastes a skincare, sunscreen, makeup, or haircare INCI ingredient list and asks if it clogs pores or triggers fungal acne (*Malassezia*).
- User wants to check pregnancy cautions (retinoids, BHA) or high-irritant additives (level 2-3).
- User wants to compare two product formulas side-by-side or look up a single canonical ingredient or alias.
- For medical diagnosis, prescribing, or clinical dermatology advice, defer to a qualified clinician.

## Prerequisites

- **Node.js 18+** (to invoke `npx -y porelab-inci-mcp-server` locally over stdio).
- No API key, no account, no cost, and no network data upload of user ingredient lists during local MCP inference.

## How It Works

### 1. Establish the inputs

Read the user's raw INCI ingredient list and product type (`leave-on` or `rinse-off`). If product type is missing, default to `leave-on` and state the assumption.

### 2. Perform the task

Run the local stdio MCP server (`porelab-inci-mcp-server`) exposing three deterministic tools:

- `check_inci_list`: tokenizes labels while preserving parenthetical synonyms and slash-joined copolymers, detects common FDA/EU 1%-line markers (`Phenoxyethanol`, `Xanthan Gum`, `Carbomer`, `Sodium Hyaluronate`), and outputs four independent scores (`1.25x` Top-5 core, `0.70x` mid-formula, `0.22x` trace `<=1%`, `0.45x` rinse-off; pregnancy flags bypass trace down-weighting).
- `lookup_ingredient`: fetches exact rule details for one canonical INCI name or alias.
- `list_high_risk_triggers`: enumerates flagged entries by category (`comedogenic`, `fungal_acne`, `pregnancy`).

### 3. Present results transparently

Output the four scores, the estimated 1% threshold line, matched triggers with rationales, and a clear disclaimer that results are educational cosmetic-labeling heuristics rather than medical or dermatological advice.

## Examples

```bash
npx -y porelab-inci-mcp-server
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "check_inci_list",
    "arguments": {
      "ingredients": "Aqua, Glycerin, Oleic Acid, Polyglyceryl-3 Oleate, Phenoxyethanol",
      "product_type": "leave-on"
    }
  }
}
```

## Limitations

- Ratings reflect published cosmetic-labeling heuristics and historical comedogenicity literature; individual skin responses vary.
- Trace percentage ordering below the 1% line is not mandated by FDA/EU rules, so positional estimates are heuristic.
- Not medical, obstetric, or dermatological advice.

## Related Open Resources

- Web analyzer: https://noncomedogenicchecker.com/
- Fungal-acne checker: https://noncomedogenicchecker.com/fungal-acne-checker/
- Formula compare: https://noncomedogenicchecker.com/compare/
- Top 100 audit (2026): https://noncomedogenicchecker.com/research/top-100-skincare-comedogenic-audit-2026/
- npm package: https://www.npmjs.com/package/porelab-inci-mcp-server
- Go module: https://pkg.go.dev/github.com/victorjones2027/inci-comedogenic-parser@v1.3.0
- Dataset archive (MIT): https://zenodo.org/records/25742538
- Source repo: https://github.com/victorjones2027/inci-comedogenic-parser
