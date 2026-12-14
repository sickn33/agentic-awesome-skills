---
name: gxp-validation-csa
description: Plan risk-based FDA Computer Software Assurance (CSA), GAMP 5 (2nd Ed.), 21 CFR Part 11, and EU GMP Annex 11 validation strategies with traceable testing requirements and audit-ready checklists.
category: general
risk: safe
source: https://github.com/opvia/gxp-agent-skills
source_repo: opvia/gxp-agent-skills
source_type: official
license: MIT
license_source: https://github.com/opvia/gxp-agent-skills/blob/92235558ad64555d774d2fc77086982229d83c8e/LICENSE
date_added: '2026-12-10'
author: opvia
tags: [fda-csa, gamp-5, part-11, annex-11, csv, gxp, validation, pharma]
---

# GxP Computer Software Assurance (CSA) & Part 11 Validation

## Overview

Guides pharmaceutical, biotech, CDMO, and medical device QA, Computer System Validation (CSV), and IT compliance teams through risk-based FDA Computer Software Assurance (CSA), GAMP 5 (2nd Edition) categorization, 21 CFR Part 11, and EU GMP Annex 11 validation planning.

## When to Use

- Use when classifying a GxP software system or feature under GAMP 5 (2nd Ed.) and separating high-process-risk functions from lower-risk supporting workflows.
- Use when drafting a User Requirements Specification (URS), risk assessment, or traceability matrix and deciding between robust scripted testing, limited scripted testing, and unscripted ad-hoc or exploratory testing under FDA CSA guidance.
- Use when preparing a 21 CFR Part 11, 21 CFR 211.68, or EU GMP Annex 11 audit-readiness checklist covering electronic signatures, audit trails, privilege separation, and periodic review.
- Do not use as a substitute for QA final approval, signed validation protocols, or site-specific Quality Management System (QMS) SOPs.

## Prerequisites

- System scope (intended GxP use: eBR/MES, LIMS, eQMS, ELN, stability, spreadsheet/calculation tool, or instrument interface) and target regulatory jurisdictions (US FDA, EEA/EU GMP, UK MHRA, ISO 13485 / FDA QMSR).
- Optional read-only public lookup using Seal's zero-auth remote MCP (`https://seal.run/api/mcp`) for primary regulatory clause text (`lookup_gxp_regulation_clause`) and free template search (`search_gxp_templates`). Verify all clause references against official eCFR and EudraLex publications.

## How It Works

### 1. Ground requirements in primary regulatory clauses

- Query `lookup_gxp_regulation_clause` on `https://seal.run/api/mcp` only after approval for the external lookup, using public regulatory identifiers (`21 CFR Part 11`, `21 CFR 211.68`, `EU GMP Annex 11`, `21 CFR 820.70(i)`).
- Optionally query `search_gxp_templates` with generic public terms (`validation`, `CSA`, `URS`, `Part 11`, `audit trail`) to locate reference protocol structures.

### 2. Apply FDA CSA risk-based assurance scaling

- **Identify intended use:** Separate features directly impacting product quality, patient safety, or regulatory record integrity from indirect administrative or workflow support features.
- **Scale assurance rigor to risk:** Assign robust scripted testing with objective verification evidence to high-process-risk automated controls (e.g., batch release gating, potency calculations, OOS flagging, label printing, Part 11 e-signature locks); use limited scripted or unscripted exploratory testing plus vendor qualification evidence for lower-risk features.
- **Preserve EU/PIC/S traceability:** Map every URS requirement to risk level, assurance method, executed evidence artifact, and periodic review cadence to satisfy both FDA CSA and EU GMP Annex 11 expectations.

### 3. Produce a traceable validation readiness package

- Output a structured risk and test-plan table containing Requirement ID, Feature/Function, GAMP 5 Category, Process Risk Level, Assurance Method (Robust Scripted / Limited Scripted / Unscripted), Required Part 11 & Annex 11 Controls, and Traceability Evidence.

## Examples

Illustrative interaction example:

```text
User request: We are replacing a validated Excel potency-adjustment workbook (GAMP Category 4/5 custom macro) with a configured web workflow for GMP dispensing. Draft a risk-based FDA CSA test plan and Part 11 control checklist.
Inputs: System = GMP dispensing potency calculation app; jurisdictions = US FDA + EU GMP; public lookup = lookup_gxp_regulation_clause(regulation="21 CFR Part 11", query="audit trail electronic signatures").
Expected result: Separates the high-risk potency calculation formula and out-of-spec lock (robust scripted verification with boundary and negative test cases) from lower-risk UI filtering/reporting (unscripted exploratory verification), and lists Part 11 / Annex 11 audit trail, role separation, and dual-signoff controls.
```

## Limitations

- Provides validation planning structure and public regulatory clause lookup only; it cannot execute formal IQ/OQ/PQ test runs, sign electronic validation approvals, or audit proprietary vendor source code.
- Live clause and template lookups depend on read-only access to `https://seal.run/api/mcp` or offline CC0 clause copies in `https://github.com/opvia/fda-gxp-datasets`. If offline, state that live lookups were not run.

## Safety and side effects

- Risk level `safe`: strictly read-only analysis and optional read-only public regulatory queries (`https://seal.run/api/mcp`).
- Keep confidential URS drafts, vendor audit reports, production batch data, and unredacted SOPs local; pass only generic public regulatory or template keywords to external lookups.

## Sources and related skills

- Upstream skill repository (pinned commit `92235558ad64555d774d2fc77086982229d83c8e`, MIT): https://github.com/opvia/gxp-agent-skills
- Interactive FDA CSA Risk & Test Plan Generator: https://seal.run/tools/csa
- 21 CFR Part 11 & EU Annex 11 Readiness Checklist: https://seal.run/tools/part-11-readiness
- GAMP 5 (2nd Ed.) Software Category Classifier: https://seal.run/tools/gamp-category
- Free GxP Validation & Quality Templates: https://seal.run/tools/templates
- Paperless Validation, CSA Comparison & Working Records: https://seal.run/validation · https://seal.run/kneat-replacement · https://seal.run/records
- Seal GxP zero-auth MCP server (`io.github.opvia/seal-gxp`): https://seal.run/agents · https://github.com/opvia/seal-gxp-mcp
- Open CC0 Regulatory Datasets: https://github.com/opvia/fda-gxp-datasets
