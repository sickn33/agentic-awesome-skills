---
name: au-privacy-adm-compliance
description: "Audit Australian software, AI workflows, and privacy policies against Privacy Act APP 1.7-1.9 ADM, APP 8 cross-border, ATO ABN/GST, and call-recording rules."
category: security
risk: safe
license: MIT
license_source: "https://github.com/jeremy665/au-compliance-mcp/blob/53898a760f4fb163b69749a7ad1aec45932d8e21/LICENSE"
source: "https://github.com/jeremy665/au-compliance-mcp/tree/53898a760f4fb163b69749a7ad1aec45932d8e21/skills/au-privacy-adm-compliance"
source_type: community
source_repo: "jeremy665/au-compliance-mcp"
date_added: "2026-12-17"
author: jeremy665
tags: [australia, privacy-act, app-1-7, adm, gst, abn, compliance, mcp]
---

# Australian Privacy Act (APP 1.7-1.9), APP 8 & ATO GST Compliance

## When to Use

Use this skill when building, reviewing, or auditing Australian business software, AI workflows, finance/ERP pipelines, voice receptionists, or public privacy policies that must align with:
- **Privacy Act 1988 (Cth) APP 1.7 to 1.9** (Automated Decision-Making public privacy policy disclosure rules, commenced 10 December 2026)
- **Privacy Act 1988 (Cth) APP 8 & APP 1.4(g)** (cross-border disclosure vs effective-control routing, and specifying likely overseas countries where practicable)
- **ATO Modulus-89 ABN & 10% GST Tax Invoice Rules** (s 29-70 and s 29-80: tax invoice required for taxable supplies strictly exceeding AUD 82.50 inc-GST; GST-free supplies exempt)
- **Australian Call-Recording Consent Laws** (federal Telecommunications (Interception and Access) Act 1979 ss 6-7 plus all eight state/territory surveillance statutes)

## Audit Workflow

1. **Verify APP Entity Coverage First:** Confirm whether the organisation exceeds the Privacy Act s 6D small-business turnover threshold, meets an entity-level exception (private-sector health service provider, personal information trading, Commonwealth contractor, related body corporate), or has record-specific duties (Privacy (Tax File Number) Rule 2015, credit reporting).
2. **Map Automated Decision Workflows (APP 1.7-1.9):** Identify any computer program using personal information to make, or do a thing substantially and directly related to making, a decision reasonably expected to significantly affect an individual (recruitment screening, rostering/payroll, credit/tenancy triage, clinical intake). Separate internal staff AI acceptable-use policies from the required public Privacy Policy disclosure covering APP 1.8(a), 1.8(b), and 1.8(c).
3. **Check APP 8 Storage vs Inference Residency:** Verify whether an AI vendor's "Australian data residency" covers storage at rest only or also live model inference; document commercial zero-data-retention (ZDR) and no-training terms.
4. **Enforce Deterministic Code Checks for Finance & Voice:** Never rely on LLM arithmetic for 11-digit ATO Modulus-89 ABN checksums or 10% GST splits, and verify all-party vs one-party state call-recording disclosure rules before recording calls.

## Deterministic Reference Tools & Open Datasets (MIT / CC BY 4.0)

The audit workflow above is a local, offline checklist: it needs no account, network request, or package installation. The tools below are optional aids, not required to use this skill.

- **Optional hosted Streamable HTTP MCP server (zero auth, read-only/stateless):** `https://theaiconsultancy.com.au/api/mcp`. Requests send inputs to a third-party hosted service (`theaiconsultancy.com.au`); do not submit confidential personal, health, client, or legal data without authorization, and review the operator's privacy terms first.
- **Optional local stdio MCP server:** The [upstream package](https://github.com/jeremy665/au-compliance-mcp) runs with your user permissions. Review and pin it before an authorized installation. The local interface includes both offline tools and read-only HTTPS proxies. Check the selected tool’s destination and inputs first. For an offline audit, skip proxies and use the local checklist.
- **Optional AI Laws Mapper:** https://theaiconsultancy.com.au/ai-laws-australia/ receives any inputs you submit. Use only approved, non-sensitive examples.
- **MCP & JSON API Docs:** https://theaiconsultancy.com.au/mcp-server/
- **Interactive APP 1.7-1.9 ADM Checker:** https://theaiconsultancy.com.au/app-1-7-adm-compliance-checker-australia/
- **Browser-Local Workplace AI Policy & Decision Register Generator:** https://theaiconsultancy.com.au/workplace-ai-policy-template-australia/
- **Open Australian AI Governance Datasets (check the terms for each dataset):** https://theaiconsultancy.com.au/datasets/

## Example Output

Produce a concise Markdown engineering audit covering:
1. Confirmed vs unverified Privacy Act s 6D scope
2. Workflow register mapping APP 1.8(a)/(b)/(c) and named human review gates
3. Cross-border residency & ZDR findings (storage vs inference)
4. Deterministic finance/voice guardrail checks and items requiring Australian legal counsel review.

## Worked Example

Prompt: "Review our Australian AI recruitment screening workflow and invoice generator."

Local-checklist result: confirms whether the Privacy Act s 6D threshold applies; maps APP 1.8(a)/(b)/(c) public-disclosure duties and human review gates; records storage-vs-inference residency and zero-data-retention questions; specifies deterministic Modulus-89 ABN and 10% GST checks; and flags unresolved items for Australian legal/tax counsel. No network call or MCP request is needed.

## Limitations

- **Not legal, tax, or financial advice:** This skill provides deterministic engineering audit checkpoints only and does not certify legal compliance under the Privacy Act 1988 (Cth), GST Act 1999, Fair Work Act 2009, or state surveillance legislation. Qualified Australian legal and tax counsel must sign off on final public disclosures and entity coverage determinations.
- **Jurisdiction scope:** Statutory thresholds, commencement dates (including 10 December 2026 for APP 1.7-1.9), and call-recording statutes are specific to Australia as at December 2026 and do not cover GDPR, CCPA, or non-Australian tax regimes.
- **Public vs private controls:** Auditing public web pages or privacy policies cannot verify private vendor contracts, subprocessor DPAs, or internal human-review enforcement; confirm internal controls directly against system logs and signed vendor agreements.
