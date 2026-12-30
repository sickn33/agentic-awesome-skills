---
name: calibrate-comparative-instruments
description: "Use when you need to verify and calibrate custom comparators, scorers, alignment routines, and automated oracles with self-identity, known-perturbation recovery, unit/framing parity, and bias..."
category: agent-evaluation
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["verification", "blackice", "agent-discipline"]
---
# Calibrate Comparative Instruments

Before trusting a custom comparator, scorer, alignment routine, or automated oracle to diagnose defects or rank progress, verify that the instrument itself is valid, unbiased, and sensitive.

## When to Use

- Building, modifying, or relying on a custom similarity metric, alignment search, scoring harness, or automated comparison pipeline.
- Whenever a custom metric produces surprising scores, pins to a search boundary, or contradicts direct inspection of the underlying outputs.

Do NOT use for transparent, standard deterministic checks (exact equality, schema validation, ordinary unit assertions) where the check's behavior is already obvious.

## Principles

1. **Test self-identity and known perturbations first.** Any valid comparator must give a perfect score when comparing an item against itself, and it must accurately recover a deliberately injected shift, offset, or defect. Run perturbation checks on varying, high-signal cases—static or flat inputs carry no signal to align on.
2. **Enforce a coherent global model instead of per-sample cherry-picking.** Letting each sample independently pick its best-matching partner inflates scores and hides structural misalignment. Apply one consistent global alignment or transformation across the comparison.
3. **Audit units, scale, and observation framing on both sides.** Silent mismatches in units (such as seconds vs. milliseconds), scaling, or capture bounds distort every downstream number. Never assume the subject cannot alter its own framing or scale at runtime.
4. **Inspect the objective landscape when optimization looks suspicious.** When an alignment or search hits its window boundary or returns flat zeros, examine the raw cost curve directly—this usually signals an unnormalized or saturated cost function, unpenalized unmatched items, or biased tie-breaking rather than a true optimum.
5. **Measure systematic bias across multiple cases and guard against shared-defect agreement.** An instrument's latency or offset measured on one item often varies across items; check whether bias is global or per-case, and report raw readings alongside bias-corrected ones. Watch for false agreement where two sides match only because both share the same capture or preprocessing flaw.

## Method

1. Run a self-identity check (`compare(x, x)`) and verify it returns the exact perfect score across both rich and edge-case (flat/empty) inputs.
2. Inject known perturbations (such as controlled shifts or synthetic errors) on multiple active, non-static cases and verify the instrument recovers each perturbation accurately.
3. If recovery fails, pins to a search edge, or shows a constant offset:
   - Inspect the raw objective landscape for saturation, missing penalties for unmatched items, or tie-break bias.
   - Check unit parity, coordinate/framing geometry, and scale on both sides.
   - Test whether any systematic offset is constant across all cases or varies per item.
4. Spot-check surprising agreements as well as surprising drops by inspecting the raw captured inputs directly, confirming that a high score is not shared-defect agreement.
5. Retain raw measurements alongside any calibrated or bias-corrected figures so adjustments remain auditable.

## Warning Signs

- Trusting a custom score without ever checking what it returns when an item is compared against itself.
- Letting an alignment tool match each point independently to its closest neighbor and reporting the inflated average.
- Accepting an alignment result that lands right on the search-window boundary or returns 0.00 across every test.
- Calibrating an alignment or recovery test on a static/constant case that has no signal to discriminate shifts.
- Measuring an instrument offset on one example and subtracting it globally without checking whether other cases have different offsets.
- Celebrating agreement between two outputs without checking whether both were distorted by the same capture or preprocessing bug.

## Example

Someone builds a custom alignment and similarity scorer to compare two systems across a 14-case suite, and the scorer reports a 0.00 offset and a sharp score drop on one case.

- **Wrong:** Accept the 0.00 offset as proof of perfect alignment and start debugging the subject for the single-case drop.
- **Right:** Test self-identity first, inject known shifts on varying cases to confirm the scorer recovers them, inspect the cost landscape when it stays flat or hits the boundary, check whether units and capture framing match on both sides (including whether the outlier changed its own scale), and measure per-case instrument bias while keeping raw values recorded.
- **Boundary:** If you are comparing outputs with a standard deterministic assertion or exact diff where no custom scoring or alignment heuristic is involved, skip instrument calibration and inspect the diff directly.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `calibrate-comparative-instruments-20261229`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
