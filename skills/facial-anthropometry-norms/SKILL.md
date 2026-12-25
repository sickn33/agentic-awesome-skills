---
name: facial-anthropometry-norms
description: "Compute deterministic craniofacial ratios, classify 6 face shapes, describe canthal tilt and sample CIE Lab color for personal styling."
category: science
technologies: [MediaPipe, WebAssembly, MCP]
risk: safe
source: self
source_type: self
date_added: "2026-12-25"
author: ShuanggeAI
tags: [anthropometry, computer-vision, geometry, colorimetry, personal-styling]
---

# Facial Anthropometry & Personal Styling Norms

## Overview

Provides illustrative craniofacial proportion equations, 6-class face shape decision boundaries, optical focal-length distortion guardrails, and CIE L*a*b* / Individual Typology Angle (ITA°) measurements. Designed strictly for non-clinical personal styling (eyewear frame sizing, haircut counterbalancing, color palette pairing, and camera perspective guidance) rather than medical or surgical advice.

## When to Use

- Use when a user or agent needs styling heuristics to classify a face shape (`Oval`, `Round`, `Square`, `Heart`, `Diamond`, `Oblong`) from measured landmarks or millimeter caliper inputs.
- Use when computing bilateral symmetry deviation, vertical facial thirds (`1:1:1`), horizontal facial fifths, classical golden ratio (`1.618`) proximity, facial width-to-height ratio (FWHR), roll-compensated canthal tilt degrees, or CIE L*a*b* sample measurements.
- Use when explaining why close-range wide-angle (`24 mm` at `30 cm`) smartphone selfies distort nasal width and misclassify face shapes compared with `50 mm` / `1.5 m` longer-distance portraits.
- Do not use for clinical diagnosis, cosmetic surgery planning, dermatological assessment, or biometric identity verification.

## Prerequisites

- Pure mathematical formulas require zero network access, zero credentials, and zero paid APIs.
- Use only consented measurements locally. Never transmit photos or coordinates, identify a person or retain a biometric profile.

## How It Works

### 1. Validate optical distance and normalize head roll

Before evaluating any geometric ratio, confirm whether input coordinates came from a close-range smartphone selfie (`~30 cm`, `24 mm` equivalent) or an longer-distance portrait (`>= 1.5 m`, `~50 mm` equivalent). Per Ward et al. (2018) in *JAMA Facial Plastic Surgery*, `30 cm` selfies exaggerate central nasal width by roughly 30 percent and narrow apparent temple/jaw width.

If 2D landmark coordinates are provided, compute inter-ocular roll from the line connecting the two eye centers (`atan2(dy, dx)`) and counter-rotate all coordinates around the midpoint before measuring vertical or horizontal spans.

### 2. Apply six-class face shape boundaries

Treat these ranges as styling heuristics. Report overlaps or no match. Avoid judgments about beauty or health. Validate all spans as positive finite numbers before dividing. Using consistent units (`mm`, `cm`, or roll-normalized `px`):
- `L` = vertical facial height (`trichion` hairline to `menton` chin tip)
- `C` = bizygomatic cheekbone width
- `J` = bigonial mandibular jaw width
- `F` = frontotemporal forehead width

| Face Shape | Length-to-Width (`L / C`) | Forehead-to-Cheek (`F / C`) | Jaw-to-Cheek (`J / C`) |
| :--- | :--- | :--- | :--- |
| **Oval** | `1.46 - 1.60` | `0.78 - 0.90` | `0.72 - 0.85` |
| **Round** | `1.18 - 1.38` | `0.80 - 0.92` | `0.78 - 0.88` |
| **Square** | `1.18 - 1.42` | `0.88 - 0.98` | `0.88 - 0.98` |
| **Heart** | `1.35 - 1.55` | `0.90 - 1.05` | `0.64 - 0.76` |
| **Diamond** | `1.40 - 1.60` | `< 0.84` | `< 0.78` |
| **Oblong** | `> 1.60` | `0.82 - 0.95` | `0.80 - 0.92` |

### 3. Compute disclosed 4-pillar harmony & CIE L*a*b* colorimetry

1. **Optional user-defined styling index (`0-100`)**:
   - Skip this index unless the user supplies all four component scores on the same 0–100 scale. It has no validated interpretation.
   - `Harmony = 0.35 * Bilateral_Symmetry + 0.25 * Vertical_Thirds + 0.25 * Horizontal_Fifths + 0.15 * Phi_Proximity`
2. **Roll-Compensated Canthal Tilt (degrees)**:
   - `tilt_deg = degrees(atan2(y_medial - y_lateral, abs(x_lateral - x_medial)))` (positive = lateral canthus higher than medial canthus; neutral `-1.0°` to `+2.0°`, positive `> +2.0°`, negative `< -1.0°`).
3. **Individual Typology Angle (Chardon ITA°)**:
   - `ITA_deg = degrees(atan2(L_star - 50.0, b_star))` (only for positive b_star, where `L*`, `a*`, `b*` are white-balanced CIE L*a*b* cheek/forehead samples under indirect daylight).

### 4. Verify the result

Confirm that all four input spans (`L`, `C`, `J`, `F`) are positive finite numbers, check whether ratios fall near a boundary margin (`+/- 0.03`), and explicitly report boundary ambiguity and lens-distance caveats alongside non-surgical styling recommendations.

## Examples

```text
User request: Classify my face shape and recommend balanced eyewear frame styles from these longer-distance portrait measurements: L = 192 mm, C = 138 mm, F = 128 mm, J = 101 mm.
Inputs: L = 192, C = 138, F = 128, J = 101 (50 mm lens at 1.5 m distance)
Expected result (illustrative):
- L / C = 1.39 (Heart band: 1.35 - 1.55)
- F / C = 0.93 (Heart band: 0.90 - 1.05)
- J / C = 0.73 (Heart band: 0.64 - 0.76)
- Classification: Heart face shape (moderate confidence; L/C near lower edge).
- Styling counterbalance: Light-rim or bottom-weighted oval/aviator eyewear frames and chin-length layered volume to balance upper-third width against the narrower mandibular taper.
```

## Limitations

- Single 2D photographs without known focal length cannot separate true anatomical nasal width from wide-angle perspective distortion (`24 mm` phone lens at `30 cm`).
- Indoor warm tungsten or cool shade lighting skews raw RGB-to-Lab conversion; ambient white-balance calibration is required before inferring skin undertone.
- Borderline measurements within `0.03` of two adjacent face-shape ranges should be reported as blended shapes rather than forced into one rigid label.

## Safety and side effects

- **Risk level:** `safe` — pure deterministic geometry and styling guidance with zero file writes, zero shell execution, and zero biometric data storage.
- Never transmit user photographs to remote servers when running local numeric formulas; never output clinical, diagnostic, or cosmetic-surgery recommendations.

## Sources and related skills

- Ward B, Ward M, Fried O, Paskhover B (2018), *Nasal Distortion in Short-Distance Photographs: The Selfie Effect*, JAMA Facial Plastic Surgery — https://pubmed.ncbi.nlm.nih.gov/29494735/
- CC BY 4.0 Craniofacial Prevalence & 24 mm Lens Distortion Dataset (Harvard Dataverse) — https://doi.org/10.7910/DVN/K3GLJH
- Upstream open-source skill repository — https://github.com/ShuanggeAI/facial-anthropometry-skill
- Developer documentation & stateless read-only Streamable-HTTP MCP reference — https://facescanlab.com/developers
- Browser-local WebAssembly reference calculators:
  - Face shape classifier — https://facescanlab.com/tools/face-shape
  - Hairstyle counterbalancing guide — https://facescanlab.com/tools/hairstyle-finder
  - 12-season CIE L*a*b* color analysis — https://facescanlab.com/tools/color-analysis
  - Non-reversed true mirror — https://facescanlab.com/tools/true-mirror
  - Disclosed harmony & structural ratio calculators — https://facescanlab.com/tools/attractiveness and https://facescanlab.com/tools/psl-score
