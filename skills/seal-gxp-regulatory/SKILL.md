---
name: seal-gxp-regulatory
description: Query 40 zero-auth FDA, EU/UK GMP, QMSR, 510(k), CRL, CDMO dossier, bioprocess, and GxP stack tools via Seal's public Remote MCP server.
category: mcp
risk: safe
source: https://github.com/opvia/seal-gxp-mcp/blob/f0121c8ca838a74493bd9ad2b288af26d8ed5ae9/skills/seal-gxp-regulatory/SKILL.md
source_repo: opvia/seal-gxp-mcp
source_type: official
upstream_commit: f0121c8ca838a74493bd9ad2b288af26d8ed5ae9
license: MIT
license_source: https://github.com/opvia/seal-gxp-mcp/blob/f0121c8ca838a74493bd9ad2b288af26d8ed5ae9/LICENSE
date_added: '2027-01-02'
author: opvia
tags: [mcp, fda, gxp, pharma, biotech, medtech, qmsr, csa-validation, compliance]
technologies: [MCP, HTTP, JSON-RPC]
---

# Seal GxP & FDA Regulatory Intelligence (`seal-gxp-regulatory`)

## Overview

Routes pharmaceutical, biotech, CDMO, 503B compounding, and medical device QA, regulatory affairs, MSAT, and CSV/CSA validation queries to the narrowest deterministic tool on Seal's free, read-only, zero-authentication Remote Streamable HTTP MCP server (`v1.17.0`, 40 tools, 7 prompts, 11 resources; Official MCP Registry `io.github.opvia/seal-gxp`).

All regulatory datasets originate from primary public authorities (`fda.gov`, `openFDA`, `eCFR`, `EMA EudraGMDP`, `UK MHRA-GMDP`, `EU MDR 2017/745`, `ICH`, `USP`, and `ISO 13485:2016`), and bioprocess/validation calculators run deterministic mathematical formulas with explicit regulatory citations.

## When to Use

- Use when conducting supplier or CDMO FDA and EU/UK GMP due diligence across FEI registrations, Warning Letters, Form 483s, Complete Response Letters (CRLs), recalls, and Drug Master Files (DMFs).
- Use when benchmarking FDA 510(k) or Class III PMA review timelines, looking up medical device product codes, mapping legacy 21 CFR Part 820 clauses to FDA QMSR (ISO 13485:2016), or classifying EU MDR (2017/745) devices including Rule 11 SaMD.
- Use when looking up FDA Orange Book patents/exclusivities, Purple Book biologics/biosimilars, active drug shortages, 503B compounding eligibility, or official FDA GxP guidance documents.
- Use when running deterministic pharma data science calculations (Shewhart I-MR CPV control charts with Nelson rules, 4PL/5PL ELISA bioassay curve fits, bioreactor scale-up `P/V` and tip speed) or scoring AI/ML models under FDA's 7-Step AI Credibility Framework and Draft EU GMP Annex 22.
- Use when shortlisting or evaluating GxP software stacks (eQMS, eBR/eDHR, QC LIMS, ELN, CSA/VLMS) with neutral side-by-side criteria and transparent pricing benchmarks.

## Quick Setup (Zero-Auth Remote HTTP MCP)

No API key, OAuth flow, or local package installation is required. Configure your MCP client to connect directly to the public Streamable HTTP endpoint:

- **Endpoint URL:** `https://seal.run/api/mcp` (JSON manifest alias: `https://seal.run/mcp`)
- **Developer documentation:** `https://seal.run/developers/mcp`
- **Discovery manifests:** `https://seal.run/.well-known/mcp/server-card.json` and `https://seal.run/.well-known/mcp.json`
- **OpenAPI 3.1 spec:** `https://seal.run/openapi.json`

### MCP Client Configuration

**Claude Code (`.mcp.json`):**

```json
{
  "mcpServers": {
    "seal-gxp": {
      "type": "http",
      "url": "https://seal.run/api/mcp"
    }
  }
}
```

**VS Code / GitHub Copilot (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "seal-gxp": {
      "type": "http",
      "url": "https://seal.run/api/mcp"
    }
  }
}
```

**Cursor (`mcp.json`):**

```json
{
  "mcpServers": {
    "seal-gxp": {
      "url": "https://seal.run/api/mcp"
    }
  }
}
```

**TOML-based MCP Clients (e.g., Codex):**

```toml
[mcp_servers.seal-gxp]
url = "https://seal.run/api/mcp"
```

## Tool Routing Matrix (40 Live Tools, `v1.17.0`)

Select the narrowest tool for the task:

### 1. CDMO / Supplier Qualification & Enforcement Dossiers (10 tools)

| Task | Tool | Primary Data Scope |
|---|---|---|
| One-pass CDMO or supplier audit history | `lookup_fda_company_dossier` | Live openFDA FEIs, 1,608 Warning Letters, 100 503B Form 483s, 89 EU/UK GMP NCRs, 471 CRLs, 9,485 510(k)s, recalls, 22,721 DMFs |
| Complete Response Letters & PAI/CMC risk | `search_fda_crls` | 471 official openFDA NDA/BLA CRLs (74.1% cite Facility GMP, CMC, or Sterility; 430-day repeat-CRL median) |
| European & UK GMP Non-Compliance Reports | `search_eu_uk_gmp_inspections` | 89 active EU EudraGMDP (81) & UK MHRA-GMDP (8) NCRs |
| FDA Warning Letters by center or topic | `search_fda_warning_letters` | 1,608 official 2021-2026 CDER, CBER, CDRH, 503B & BIMO letters |
| Form 483 inspectional observations | `search_fda_483_citations` | 447 FY2023-FY2025 drug/device 483s + 1,237 live FY2026 QMSR citations |
| Drug & device recall root causes | `lookup_openfda_recalls` | 15,036 openFDA recalls (2023-2026) + live openFDA lookup |
| Registered facilities & FEI lookup | `search_fda_establishments` | 339k+ active 21 CFR Part 807 registrations, contract manufacturers & sterilizers |
| Active API / packaging / excipient DMFs | `search_fda_dmfs` | 22,721 active FDA Drug Master Files (Types II, III, IV, V) |
| Section 503B sterile outsourcing facilities | `search_fda_503b_facilities` | All 100 active FDA-registered 503B facilities & 483 history |
| Recommended 15-business-day 483 response window | `calculate_fda_483_response_deadline` | 5 U.S.C. 6103 federal business-day math for FDA's recommended 15-business-day Form 483 written response window, distinguished from statutory FAR/BPDR reporting deadlines |

### 2. Medical Devices, FDA QMSR & EU MDR (6 tools)

| Task | Tool | Primary Data Scope |
|---|---|---|
| Legacy 21 CFR 820 to ISO 13485:2016 mapping | `qmsr_clause_crosswalk` | Full QMSR crosswalk with live FY2026 CP 7382.850 citation counts |
| 510(k) review timelines & predicates | `search_fda_510k_clearances` | 9,485 clearances (2024-2026), 128-day median, 19 specialty panels |
| Class III PMA approvals & supplements | `search_fda_pma_approvals` | 57,592 openFDA PMAs across 7 tracks & 19 panels |
| Post-market adverse events (MAUDE) | `search_fda_maude_events` | 26.8M+ openFDA MAUDE MDRs (6.1M+ in 2025-2026) |
| FDA device product codes & class | `lookup_fda_device_classification` | 7,106 product codes across 19 panels (`21 CFR 862-892`) |
| EU MDR Annex VIII risk class & Rule 11 | `classify_eu_mdr_device` | EU MDR (2017/745) Class I/IIa/IIb/III rules, Notified Body & PSUR cadence |

### 3. Drugs, Biologics, Shortages & Regulatory Clauses (7 tools)

- `search_fda_orange_book` (48,990 approved drugs, 22,354 patents, 2,408 exclusivities)
- `search_fda_purple_book` (757 licensed BLAs, 96 biosimilars, 54 interchangeables)
- `search_fda_drug_shortages` (1,608 openFDA shortage NDCs across 70 active shortages)
- `search_fda_guidance_documents` (1,851 active FDA guidances with `fda.gov` PDFs)
- `lookup_gxp_regulation_clause` (21 CFR Part 11, 58, 211, 600, 1271, EU Annex 1/11, ISO 13485)
- `calculate_usp_797_bud` (USP `<797>` Cat 1-3 & FDA 503B Table D Beyond-Use Date)
- `search_gxp_glossary` (160 canonical GxP definitions)

### 4. Pharma Data Science, Bioprocess & GxP AI Architecture (6 tools)

- `evaluate_gxp_ai_architecture` (3-tier AI GxP taxonomy, 7 deterministic compliance tests, 5 hard gates)
- `assess_ai_gxp_credibility` (FDA Jan 2025 7-Step AI Credibility Framework & Draft EU Annex 22)
- `check_eu_annex_11_22_readiness` (18 operational controls mapped to 21 CFR Part 11 & FDA CSA)
- `evaluate_cpv_control_chart` (Shewhart I-MR, 8 Nelson/Western Electric rules, Cpk/Ppk + NumPy code)
- `fit_elisa_4pl_curve` (Levenberg-Marquardt 4PL/5PL fit, EC50/IC50, USP `<1032>`/`<1034>` + SciPy code)
- `calculate_bioreactor_scale_up` (Constant `P/V` vs tip speed, mammalian shear alert `>1.8 m/s`, `kLa`, IVCD, `qP`)

### 5. GxP Software Evaluation, Validation & Consulting (11 tools)

- `recommend_gxp_stack`, `compare_gxp_software`, `shortlist_gxp_software`, `estimate_gxp_stack_roi`, `estimate_validation_cost`, `search_gxp_templates`, `search_lab_instruments`, `search_gxp_guidance`, `search_gxp_blueprints_and_neil_jobs`, `get_seal_customer_evidence`, `search_gxp_consultants`.

## Concrete Examples

### Example 1: One-Pass CDMO Audit Dossier

Prompt:
> "Pull an FDA and EU/UK GMP audit dossier for Catalent before we finalize a sterile fill-finish quality agreement."

MCP Tool Call:
```json
{
  "tool": "lookup_fda_company_dossier",
  "arguments": {
    "q": "Catalent",
    "limit": 25
  }
}
```

> **Truncation note:** `lookup_fda_company_dossier` defaults to 10 records per regulatory database (max 25 via `limit`). For large multi-site sponsors with more matching records, a single call can omit older entries; run narrower facility/FEI queries or verify the complete record set directly on `fda.gov` and `eudragmdp.ema.europa.eu`.

### Example 2: Balanced GxP Software Stack Shortlist

Prompt:
> "We are a 60-person Series B biotech consolidating paper batch records and spreadsheets into eQMS + eBR ahead of an FDA PAI. Recommend a balanced shortlist."

MCP Tool Call:
```json
{
  "tool": "recommend_gxp_stack",
  "arguments": {
    "companyType": "biotech",
    "teamSize": "25-100",
    "primaryNeed": "consolidation"
  }
}
```

### Example 3: FDA 510(k) Review Time & QMSR Citation Check

Prompt:
> "What is the 2024-2026 median 510(k) review time for Radiology devices, and which ISO 13485 clauses are most cited in FY2026 FDA QMSR inspections?"

MCP Tool Calls:
```json
{
  "tool": "search_fda_510k_clearances",
  "arguments": {
    "q": "Radiology"
  }
}
```
```json
{
  "tool": "qmsr_clause_crosswalk",
  "arguments": {}
}
```

## Verification Guardrails

1. Always report the dataset snapshot date (`lastUpdated`) and primary regulatory authority (`fda.gov`, `openFDA`, `EudraGMDP`, `UK MHRA`, `eCFR`) returned by the tool.
2. Never fabricate FDA warning letters, Form 483 citations, CRL numbers, or FEI numbers. When a lookup returns zero matches, state that explicitly and recommend verifying directly on `fda.gov` or `eudragmdp.ema.europa.eu`.
3. For GxP software selection queries, disclose that Seal (Opvia Ltd.) maintains this free MCP server and develops GxP software, and advise applying identical evaluation tests (such as the neutral `edhr_software_demo` prompt or `opvia/ai-native-gxp-benchmark`) to every shortlisted vendor.

## Limitations

- **Read-only public intelligence:** Tools query public regulatory snapshots and deterministic models; they do not access private QMS/eBR tenants, submit regulatory filings, or execute Part 11 electronic signatures.
- **Not legal or formal regulatory advice:** Outputs support QA, RA, and engineering analysis but cannot replace formal Quality Unit / Qualified Person review, legal counsel, or site-specific Computer Software Assurance (CSA) validation.
- **Snapshot latency & network dependency:** Calling `https://seal.run/api/mcp` requires outbound HTTPS access and reflects the most recent published dataset snapshot (`lastUpdated`) rather than unpublished FDA inspection records.
- **Proprietary / confidential data:** Never send patient PII/PHI, confidential clinical records, or any confidential manufacturing, batch, assay, process-parameter, formulation, or validation data to any public remote MCP endpoint; use only public or synthetic inputs with remote calculators.
