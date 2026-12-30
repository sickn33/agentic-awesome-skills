---
name: independent-checks-and-falsification
description: "Find independent ways to test or falsify a claim, model, or solution when no ready-made answer key exists, avoiding single-case coincidences and circular self-checking."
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
# Independent Checks and Falsification

When no ready-made answer key exists, or when a check could pass even if your understanding is wrong, look for independent signals that could actually disprove you.

## When to Use

- Working without an existing benchmark, rubric, or verification suite that covers what actually matters.
- Debating how a real system, process, or reference behaves on an edge case when written descriptions are silent or unclear.
- Relying on a check that might stay green by coincidence rather than because the underlying reasoning holds.

Do NOT use when an existing check already tests the exact question on representative real cases, or for trivial work where direct inspection is clearer.

## Principles

1. **Look for properties that must hold if you are right.** Even without a second implementation or answer key, reality usually offers independent constraints: reversibility, conservation of totals or structure, cross-checking from an independent angle, or observable downstream behavior.
2. **Test disputed questions with small, direct experiments.** When two explanations conflict and the subject can be observed, prefer a small, targeted test that separates them over extended debate in prose.
3. **Distrust agreement on one easy case.** Rival explanations often agree on defaults, simple inputs, first steps, or fresh state. Look for cases where plausible wrong models would actually diverge: varied conditions, repeated steps, or reused/replaced items.
4. **Confirm your check can actually say no.** A check that has never rejected a broken case offers weak assurance. For important conclusions, look for a non-destructive way to confirm sensitivity (a separate counterexample, copy, or toggle) without risking live work.

## Clues on What to Explore

- **Invariants:** What should stay unchanged, balance out, or return intact if the work is sound?
- **Discriminating cases:** What condition would break a plausible alternative explanation?
- **Small experiments:** What single change isolates one disputed question cleanly?
- **Sensitivity:** If the core rule or assumption were wrong, would any current check actually notice?

## Warning Signs

- Relying only on clean, hand-picked examples when real cases are available (if none exist yet, explore boundary or adversarial cases instead of stalling).
- Arguing in prose about an observable behavior when a quick direct check could settle it.
- Treating agreement on a single simple case or first step as proof of the general rule.
- Trusting a critical check without any evidence that it would fail on a wrong answer.

## Example

Someone builds a new calculation, workflow, or translation with no existing answer key.

- **Wrong:** Tries one simple default case, sees a plausible result, and treats the approach as proven.
- **Right:** Looks for independent properties that must hold on real cases (such as balance, reversibility, or cross-checks), tries varied and repeated cases where rival models would disagree, settles an ambiguous edge case with a small direct test, and confirms the main check would actually catch a wrong version.
- **Boundary:** If a reliable check already covers the real behavior directly, use it instead of inventing extra work.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `independent-checks-and-falsification-20261229`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
