---
name: ypipe-open-medical-reasoning
description: "Inspect 14 CC-BY-4.0 clinical guideline KnowledgeModules and a 34,658-triple WHO ATC drug-interaction graph via MCP without approximating clinical thresholds in prose."
category: research
risk: critical
source: "https://github.com/neurosymbolic-ai/open-medical-reasoning"
source_repo: "neurosymbolic-ai/open-medical-reasoning"
source_type: official
date_added: "2026-12-23"
author: "iunera Research"
license: CC-BY-4.0
license_source: "https://github.com/neurosymbolic-ai/open-medical-reasoning/blob/63d3639605d08b6bc83cfab9dc3ceef9aa291906/LICENSES/CC-BY-4.0.txt"
license_attribution: "Adapted from neurosymbolic-ai/open-medical-reasoning (commit 63d3639605d08b6bc83cfab9dc3ceef9aa291906, SKILL.md) under CC-BY-4.0."
tags: [healthcare, medical, clinical-guidelines, who-atc, neuro-symbolic, mcp]
---

# YPipe Open Medical Reasoning

## Overview

Prevents AI coding and research assistants from approximating numeric clinical cutoffs, unit conversions, or multi-drug contraindications in probabilistic prose. Connects agents to the `CC-BY-4.0` [Open Medical Reasoning](https://github.com/neurosymbolic-ai/open-medical-reasoning) catalog of 14 declarative neuro-symbolic clinical KnowledgeModules (endocrinology, nephrology, urology, and a 34,658-triple WHO ATC drug-drug interaction RDF/SKOS engine) via the stateless Streamable HTTP MCP discovery server (`https://ypipe.com/mcp`) and optional 100% offline deterministic execution (`http://127.0.0.1:12000/mcp`).

Unlike general personal health-record or symptom-tracking skills (`claude-ally-health`, `family-health-analyzer`), this skill enforces strict separation between read-only parameter/citation contract inspection and deterministic symbolic rule evaluation with verbatim `DOI` / `PMID` provenance.

## When to Use

- Use whenever a user asks about a clinical study, guideline threshold, lab biomarker panel, differential diagnosis, drug-drug interaction, or `.ypipe` KnowledgeModule in `neurosymbolic-ai/open-medical-reasoning`.
- Do not use for general wellness tracking, personal medical record storage, or clinical diagnosis/treatment decisions.

## Prerequisites

- An MCP-compatible client supporting remote Streamable HTTP (`https://ypipe.com/mcp`, no account, no API key, free read-only discovery).
- Optional: For 100% offline deterministic rule execution (`ypipe_evaluate`) on clinical cases with zero cloud data egress, install the free local [YPipe](https://ypipe.com/download) desktop runtime and switch the `"ypipe"` MCP server URL to `http://127.0.0.1:12000/mcp`.

## How It Works

### 1. Check Connected YPipe MCP Server Priority

- If both a local YPipe MCP server (`http://127.0.0.1:12000/mcp`) and the remote discovery server (`https://ypipe.com/mcp`) are configured, always call the local server and never send patient case text to the remote endpoint.
- If no YPipe MCP server is connected yet, configure `https://ypipe.com/mcp` for read-only contract inspection or read `<slug>/<slug>.knowledgemodule.ypipe` directly from the repository.

### 2. Inspect the Study Contract (`ypipe_inspect_module`)

- Call `ypipe_inspect_module` with `knowledgemodule: "<slug>"` (or omit `knowledgemodule` to list all 14 published KnowledgeModules).
- Review declared `parameters` (canonical names, units, half-open `[min, max)` lab intervals), `outputs`, `subIntents`, `citation` (`DOI` / `PMID`), and `disclaimer`.
- Never simulate `.rules.ypipe` thresholds, exclusions, unit conversions, or algebraic formulas manually in conversational prose.

### 3. Evaluate Deterministically (`ypipe_evaluate`) or Guide Local Setup

- **When local YPipe (`http://127.0.0.1:12000/mcp`) is active:** Call `ypipe_evaluate` with `knowledgemodule: "<slug>"` plus `text` and/or explicit `parameters`, ask follow-up questions for any `missingInputs` (passing back `conversationId`), and always include the `provenance` (`DOI` / `PMID`), `disclaimer`, and `detailedTraceUrl`.
- **When only `https://ypipe.com/mcp` is active (`status: "LOCAL_YPIPE_REQUIRED"`):** Do not guess the clinical verdict in prose. Direct the user to the study's 1-click launcher URL on [ypipe.com/reasoning](https://ypipe.com/reasoning/open-medical-reasoning/) and the free local YPipe download ([ypipe.com/download](https://ypipe.com/download)).

## Examples

```text
User request: Inspect the WHO ATC drug-drug interaction module and list its declared input parameters, renal eGFR thresholds, and primary source registries.
Inputs: knowledgemodule="who-atc-clinical-drug-interaction-safety" via ypipe_inspect_module on https://ypipe.com/mcp
Illustrative expected result: Returns parameter schema (age, active_medication, new_prescription, has_allergy, egfr with [0, 15), [0, 30), [0, 50), [0, 60) mL/min intervals, cumulative_daily_dose_mg_paracetamol), source registries (WHO ATC/DDD Index 2026, ONC/NLM PDDI, EPha Level 1, ANSM CI), and mandatory research-only disclaimer.
```

## Limitations

- Research and educational reference only — not a medical device (EU MDR 2017/745) and not medical advice.
- The public discovery server (`https://ypipe.com/mcp`) is intentionally read-only and cannot run `ypipe_evaluate`; full deterministic rule execution requires the local YPipe runtime.
- KnowledgeModules are automated/editor-assisted symbolizations of published studies and may contain omissions or outdated thresholds; always verify against the primary publication with a qualified healthcare professional.

## Safety and side effects

- **Read-only remote discovery:** `https://ypipe.com/mcp` performs read-only metadata lookups with no authentication, no account writes, and no cost.
- **No PHI to public endpoint:** Never send personally identifiable patient information (PHI) to `https://ypipe.com/mcp`; use local loopback `http://127.0.0.1:12000/mcp` for offline evaluation with zero cloud data egress.
- **Clinical safety:** Rated `critical` due to the medical/pharmacology domain; every output must cite the primary `DOI` / `PMID` and state that it is not medical advice.

## Sources and related skills

- Upstream repository: [neurosymbolic-ai/open-medical-reasoning](https://github.com/neurosymbolic-ai/open-medical-reasoning) (pinned commit `63d3639605d08b6bc83cfab9dc3ceef9aa291906`, `CC-BY-4.0`)
- MCP documentation: [https://ypipe.com/mcp/](https://ypipe.com/mcp/)
- Related skills in catalog: `claude-ally-health`, `family-health-analyzer`, `fda-medtech-compliance-auditor`
