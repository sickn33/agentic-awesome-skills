# Verification and update procedure

## Choose sources that control the claim

| Claim | Verify against | Capture |
| --- | --- | --- |
| A standard or migration policy changed | NIST publication history, errata, CMVP, or the responsible sector authority | Document and version, status, publication date, affected algorithms and policy scope |
| A protocol supports a method | RFC Editor, IETF status and errata, and the appropriate registry | Normative binding, exact identifier, applicable profile, published or draft status |
| A platform can deploy it | Official provider documentation, release notes, distro backport notes, and local version or negotiation evidence where authorized | Package or module, version and build, platform, configuration, defaults, interoperability gap |
| An implementation needs patching | Vendor advisory and authoritative CVE record, then supported-branch or downstream patch notes | Affected component and versions, fixed version, prerequisites for applicability, mitigation, status date |
| A research result changes risk | Original paper or disclosure plus credible independent review of applicability | Targeted construction and parameters, theoretical or observed scope, accepted review status, what decision the evidence changes |
| Industry direction is changing | Original company statement or regulator guidance | Audience, stated recommendation, differences from normative requirements, action for the audit |

Follow search summaries to the official page. A headline or status badge alone is insufficient evidence for a new default. When sources conflict, prefer the source with direct authority over the claim and disclose unresolved differences. In a fresh advisory search, check dates and linked corrections. Treat unverified claims as watch items and leave working guidance supported by its existing sources.

## Record and apply a finding

Use this structure for actionable findings.

| Field | What to include |
| --- | --- |
| Subject and claim | Exact standard, algorithm, binding, or library version |
| Status and scope | Final, draft, selected, superseded, advisory, theoretical, or observed deployment evidence |
| Dates | Source publication or revision and date of this verification |
| Primary evidence | Direct links to the authority and any independent assessment |
| Audit decision | Update a rule, update a compatibility or patch check, log a watch item, or retain current guidance |
| Check still needed | Local runtime verification, peer support, backport status, policy applicability, or missing evidence |

For a repository copy, look for `skills/post-quantum-crypto-audit/references/standards-baseline.md`. For an installed skill, resolve the same reference inside its installed bundle. Use a known target when there are several copies. Add or edit the relevant dated entry. Make any corresponding change to the linked workflow when the prior action is now wrong. Review that the updated source supports the new action and that unrelated entries are preserved.

Suggested finish checks are a scoped diff, local link resolution, required skill metadata, and repository contribution validation when preparing a contribution. Record the documents opened, the claims resolved, and follow-ups. Avoid storing full source pages or redistributing research artifacts in a skill.
