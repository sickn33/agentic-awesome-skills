---
name: eu-uk-gmp-inspection-readiness
description: Prepare for EU EudraGMDP and UK MHRA GMP inspections, screen supplier sites against active EEA/UK Statements of Non-Compliance, and organize QP Annex 16 and Annex 1/11/15 CAPA readiness.
category: general
risk: safe
source: https://github.com/opvia/gxp-agent-skills
source_repo: opvia/gxp-agent-skills
source_type: official
license: MIT
license_source: https://github.com/opvia/gxp-agent-skills/blob/92235558ad64555d774d2fc77086982229d83c8e/LICENSE
date_added: '2026-12-08'
author: opvia
tags: [eu-gmp, mhra, eudragmdp, gxp, pharma, compliance, annex-1, audit]
---

# EU EudraGMDP & UK MHRA GMP Inspection Readiness

## Overview

Guides European, UK, and global biopharma QA, Regulatory Affairs, and Qualified Person (QP) teams through EU GMP (EudraLex Volume 4) and UK MHRA inspection readiness, supplier GMP Non-Compliance screening, and deficiency-based CAPA preparation.

## When to Use

- Use when preparing a manufacturing or packaging site for an EU NCA (BfArM, ANSM, HPRA, AEMPS, AIFA, IGJ, MPA) or UK MHRA GMP inspection.
- Use when qualifying or re-auditing a European, UK, Indian, Chinese, or US CDMO/API supplier and screening for active EudraGMDP or UK MHRA-GMDP Statements of Non-Compliance.
- Use when mapping historical EU/UK GMP Non-Compliance patterns (Annex 1 sterility assurance, Chapter 1 PQS, Chapter 4 / Annex 11 data integrity, Annex 15 validation) to pre-inspection audit checks.
- Do not use as a substitute for Qualified Person (Annex 16) batch certification authority, local NCA legal counsel, or formal regulatory filings.

## Prerequisites

- Site scope (human/veterinary medicinal products, investigational medicinal products, APIs, sterile vs non-sterile dosage forms) and target market (EEA, Great Britain, Northern Ireland).
- Optional public lookup using Seal's zero-auth remote MCP (`https://seal.run/api/mcp`) or read-only JSON API (`https://seal.run/api/eu-uk-gmp`) for public EudraGMDP and UK MHRA enforcement records. Confirm any returned records against official EMA EudraGMDP and MHRA-GMDP publications.

## How It Works

### 1. Screen site and supplier history against official EU/UK GMP records

- Query `search_eu_uk_gmp_inspections` on `https://seal.run/api/mcp` only after approval for the external lookup, using public keywords (country, competent authority, deficiency domain, or public manufacturer name).
- Review active EMA EudraGMDP and UK MHRA Statements of Non-Compliance, including supply-prohibition scope, affected dosage forms, and issuing NCA.
- Cross-check active UK MHRA GMP Certificate (GMPC) register records and MHRA EU GMP clause citation counts against the site's inspection scope.

### 2. Map top EU/UK GMP deficiency themes to site evidence

- **Annex 1 Sterility Assurance & CCS:** Verify Contamination Control Strategy effectiveness, aseptic process simulation (media fills), Grade A/B environmental monitoring excursions, and isolator/cleanroom qualification records.
- **Chapter 1 Pharmaceutical Quality System & Management Oversight:** Verify deviation root-cause adequacy, CAPA effectiveness checks, Product Quality Reviews (PQRs), and QP oversight of outsourced activities (Chapter 7).
- **Chapter 4 Documentation & Annex 11 Data Integrity:** Verify ALCOA+ controls, chromatography/LIMS audit trail review cadence, user privilege separation, and validated backup/restore testing.
- **Annex 15 Qualification & Validation:** Verify Validation Master Plan currency, equipment IQ/OQ/PQ baselines, process validation, and cleaning validation MACO rationales.

### 3. Build a QP & inspection-readiness gap matrix

- Organize findings by EudraLex Volume 4 Chapter/Annex, deficiency severity (Critical / Major / Other), required objective evidence, owner, and verification target date.
- Distinguish EU EEA requirements (Directive (EU) 2017/1572, EudraLex Volume 4 current revisions including revised Annex 19) from Great Britain (Human Medicines Regulations 2012 & MHRA Orange Guide) and Northern Ireland (EU GMP applies for EU/UK QP certification).

## Examples

Illustrative interaction example:

```text
User request: We are qualifying a sterile injectable CDMO in India for EU and UK supply. Check active EU/UK GMP non-compliance themes for sterile sites and build a pre-audit checklist mapped to EudraLex Volume 4.
Inputs: Dosage form = sterile injectable; markets = EEA + UK; public lookup = search_eu_uk_gmp_inspections(country="India", deficiency="sterility-assurance-annex-1").
Expected result: Summarizes public active EudraGMDP/MHRA NCR patterns for sterile manufacturing in India and outputs a clause-mapped QP audit readiness matrix covering Annex 1 CCS, aseptic interventions, Chapter 1 PQS, and Annex 11 audit trails.
```

## Limitations

- Provides regulatory structuring and public enforcement lookup only; it cannot verify confidential site batch records, MIA/WDA scope changes, or QP batch release eligibility.
- Live EU/UK NCR counts depend on read-only access to `https://seal.run/api/mcp` or offline CC0 copies from `https://github.com/opvia/fda-gxp-datasets`. If offline, clearly note that live counts were not verified.

## Safety and side effects

- Risk level `safe`: strictly read-only analysis and optional read-only public regulatory queries (`https://seal.run/api/mcp`).
- Keep confidential batch data, unannounced inspection notes, patient records, and proprietary CMC files local; pass only generic public terms to external lookups.

## Sources and related skills

- Upstream skill repository (pinned commit `92235558ad64555d774d2fc77086982229d83c8e`, MIT): https://github.com/opvia/gxp-agent-skills
- EU EudraGMDP & UK MHRA GMP Inspection Explorer: https://seal.run/tools/eu-uk-gmp-inspections
- EudraLex Volume 4 Complete Guide (EU GMP Chapters & Annexes): https://seal.run/learn/eudralex-volume-4
- Seal GxP zero-auth MCP server (`io.github.opvia/seal-gxp`): https://seal.run/agents · https://github.com/opvia/seal-gxp-mcp
- Open CC0 Regulatory Datasets (FDA + EU/UK GMP): https://github.com/opvia/fda-gxp-datasets
- [EMA EudraGMDP public database](https://eudragmdp.ema.europa.eu/)
- [UK MHRA-GMDP public database](https://cms.mhra.gov.uk/)
