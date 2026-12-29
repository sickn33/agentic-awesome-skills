---
name: porelab-inci-checker
description: "Parse skincare, SPF, makeup, and haircare INCI ingredient lists offline against 912 canonical rules for comedogenic, Malassezia, pregnancy, and barrier-irritant heuristics."
category: health
technologies: [nodejs, mcp, javascript, go]
risk: critical
source: self
source_type: self
date_added: "2026-12-29"
author: victorjones2027
tags: [skincare, inci, comedogenic, fungal-acne, malassezia, cosmetics, mcp]
---

# PoreLab INCI Checker

## Overview

Deterministic cosmetic INCI ingredient parser and heuristic screener backed by **912 canonical INCI rules** (863 aliases) and FDA/EU **1%-line positional weighting**. Returns four independent risk scores (comedogenic 0-5, *Malassezia* / fungal-acne, pregnancy cautions, and barrier irritants) with zero external npm dependencies.

## When to Use

- User pastes a skincare, sunscreen, makeup, or haircare INCI ingredient list and asks if it clogs pores or triggers fungal acne (*Malassezia*).
- User wants to check pregnancy cautions (retinoids, BHA) or high-irritant additives (level 2-3).
- User wants to look up a single canonical ingredient or alias.
- For medical diagnosis, prescribing, or clinical dermatology advice, defer to a qualified clinician.

## Prerequisites

- **Node.js 18+** to run `porelab-inci-mcp-server@1.0.0` locally over stdio.
- **Explicit user approval & network/cache disclosure**: Obtain user approval before running `npx porelab-inci-mcp-server@1.0.0`. The first launch downloads the pinned package from `registry.npmjs.org` and writes to the local npm cache, and subsequent `npx` launches can still contact `registry.npmjs.org` to check the package manifest before using the cache (so caching does not guarantee an offline launch). After the server starts, all INCI ingredient evaluations execute locally offline without API keys, accounts, cost, or uploading ingredient lists to any remote server.

## How It Works

### 1. Establish the inputs

Read the user's raw INCI ingredient list and product type (`leave-on` or `rinse-off`). If product type is missing, default to `leave-on` and state the assumption.

### 2. Perform the task

After obtaining user confirmation to run the pinned package, invoke `porelab-inci-mcp-server@1.0.0` locally over stdio (three deterministic tools):

- `check_inci_list`: tokenizes labels while preserving parenthetical synonyms and slash-joined copolymers, detects common FDA/EU 1%-line markers (`Phenoxyethanol`, `Xanthan Gum`, `Carbomer`, `Sodium Hyaluronate`), and outputs four independent scores (`1.25x` Top-5 core, `0.70x` mid-formula, `0.22x` trace `<=1%`, `0.45x` rinse-off; pregnancy flags bypass trace down-weighting).
- `lookup_ingredient`: fetches exact rule details for one canonical INCI name or alias.
- `list_high_risk_triggers`: enumerates flagged entries by category (`comedogenic`, `fungal_acne`, `pregnancy`).

### 3. Present results and assessment coverage transparently

Output the four scores, the estimated 1% threshold line, and matched triggers with rationales. **Always report assessment coverage and any unmatched or unrecognized ingredient tokens returned by the tool** (explicitly noting that unmatched entries were not assessed, including for pregnancy cautions, and must not be read as confirmed safe). Include a clear disclaimer that results are educational cosmetic-labeling heuristics rather than medical or dermatological advice.

## Examples

Confirm with the user before first execution (downloads pinned `1.0.0` to local npm cache):

```bash
npx porelab-inci-mcp-server@1.0.0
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
- Unmatched or novel INCI names are not scored and require independent review.
- Not medical, obstetric, or dermatological advice.

## References

- Source repository: https://github.com/victorjones2027/inci-comedogenic-parser
- npm package (`1.0.0`): https://www.npmjs.com/package/porelab-inci-mcp-server
- Open dataset (MIT): https://zenodo.org/records/25742538
- Interactive web reference: https://noncomedogenicchecker.com/
