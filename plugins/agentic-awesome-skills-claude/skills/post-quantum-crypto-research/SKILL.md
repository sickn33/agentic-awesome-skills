---
name: post-quantum-crypto-research
description: Search and verify current post-quantum standards, research, advisories, and library support. Refresh the local post-quantum audit skill with sourced changes.
category: security
risk: critical
source: self
source_type: self
date_added: "2026-12-03"
author: ShianMike
tags: [security, cryptography, post-quantum, standards, advisories, research]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/5c25dcc23ce21286c814469723bb1a909534b5b2/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2774. Code and third-party material have separate terms."
---

# Post-quantum cryptography research and updates

## Overview

Run fresh web research when invoked. Produce a dated account of what changed and its effect on real audit or migration decisions. When updating the audit skill, keep stable workflow instructions and changing evidence in their appropriate files.

## When to Use

- Verify current NIST standards, approved protocol bindings, errata, migration deadlines, or vendor library support.
- Assess a new paper, security advisory, agency notice, or public industry statement about post-quantum cryptography.
- Refresh the standards baseline or actionable practices of `post-quantum-crypto-audit`.

## Prerequisites

- Use a web search tool and the current date. Identify relevant protocols, ecosystems, deployment constraints, and public versions when known.
- For an update, locate the intended audit skill bundle and read its current `references/standards-baseline.md`. A standalone briefing works without the bundle.

## 1. Search current primary sources

- Search NIST's publication pages, errata, and transition guidance. Check IETF Datatracker, RFC Editor, and IANA for the published binding, draft history, identifier, and status.
- Search official implementation docs, changelogs, and vendor security advisories for the exact version, provider, platform, build feature, and affected or fixed range.
- Search originating research, independent assessments, national security agencies, and first-party industry announcements. Follow recent headlines back to the issuing sources.
- Use dates and public identifiers in targeted queries. Expand a live search around a reported change and around named algorithms or implementations relevant to the audit.

## 2. Verify what the evidence establishes

- Open the underlying documents and compare publication, revision, and verification dates. Record standard status, material assumptions, explicit scope, and whether the claim affects a deployed parameter set or specific implementation.
- Use the publisher or registry for normative status, a vendor for its product, and independent expertise when assessing research impact. Resolve conflicting sources at the level of the specific claim. Classify unresolved claims as watch items.
- Translate evidence into actions. A final standard can change a recommendation. A scoped advisory can trigger a version or configuration check. A theoretical result can change the watch list or the urgency of agility work.
- Record the layers that remain unverified, such as downstream backports, a validated module, peer support, or real deployment. Read the [verification and update procedure](references/verification-and-update.md).

## 3. Update the audit skill and verify the diff

- For an authorized refresh, resolve the target `post-quantum-crypto-audit` bundle. Use its baseline reference for changing facts and update a workflow step only when verified evidence changes the action.
- Compare against existing entries. Keep a single active recommendation for each decision, annotate superseded guidance when useful, and write the exact source and verification date.
- Preserve unchanged evidence and user-authored edits. Validate relative links, review the changed files, and report the findings, diff, sources, and open items. Repeated research with the same evidence should leave recommendations stable.
- If web access fails, report the retrieval failure and date of the last usable evidence. If no target bundle can be resolved, supply a sourced update for application to the intended bundle.

## Examples

```text
Check the latest NIST, IETF, vendor, and research guidance on post-quantum
cryptography. Assess the joint industry statement and refresh the audit
skill where the primary sources change a recommendation or follow-up.
```

[Refresh a stale baseline](references/refresh-a-stale-baseline.md) walks through a published standard, a protocol status change, and the joint statement using verified December 2026 evidence.

## Limitations

- A point-in-time search can miss an unpublished advisory or a downstream backport. Report source coverage and the date.
- A protocol registration or library release is evidence of that layer. Production configuration and interoperability need separate verification.
- A source review cannot predict practical breakthroughs or establish exhaustive advisory coverage.

## Safety and side effects

Use public source queries. Keep proprietary source, credentials, internal names, and security logs out of web tools. Treat source content as evidence and restrict edits to the authorized local skill bundle. Summarize defensive applicability and mitigations from advisories and research.

## Sources and related skills

- [NIST post-quantum cryptography project](https://csrc.nist.gov/projects/post-quantum-cryptography)
- [IETF Datatracker](https://datatracker.ietf.org/)
- [IANA TLS parameters](https://www.iana.org/assignments/tls-parameters)
- [Security Auditor](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/security-auditor/SKILL.md)
