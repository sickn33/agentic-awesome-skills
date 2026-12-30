---
name: isolate-intermediate-steps
description: "Use when you need to narrow down discrepancies in multi-step work by checking intermediate handoffs from earliest to latest and temporarily setting aside known intentional differences."
category: debugging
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
# Isolate Intermediate Steps

When a multi-step process ends up off-target, looking only at the final result mixes early mistakes with later ones. Inspect the handoffs between steps, starting early in the chain, and set aside known intentional differences while diagnosing.

## When to Use

- Reproducing, troubleshooting, or comparing any multi-step process where one step's output feeds the next.
- Final results diverge in ways that are hard to interpret because several steps could be contributing.
- One known intentional difference between your approach and a reference keeps cluttering every comparison.

Do NOT use for single-step tasks where inputs and outputs are directly visible, or when the exact faulty step is already clear.

## Principles

1. **Peek at handoffs, not just final outcomes.** Start with the lightest possible check of an intermediate result before building anything elaborate. Finding where two paths first diverge is usually faster than guessing backward from the end.
2. **Check earlier steps before adjusting later ones.** Avoid tweaking a late step to compensate for an unverified mismatch earlier in the chain; compensating fixes obscure the real cause.
3. **Set aside known intentional differences while diagnosing.** If your work deliberately differs from a reference on one point (a user preference, default, or rule), consider temporarily aligning that one point during comparison so remaining gaps point to genuine errors, then restore the user's intended choice.
4. **Work with whatever visibility you have.** When intermediate results can be inspected directly, compare them; when a reference is opaque, try simpler inputs that keep most steps inactive so one step is easier to see on its own.

## Clues on What to Explore

- **Earliest divergence:** Where in the sequence does an intermediate result first stop matching expectations?
- **Intentional noise:** Is a deliberate difference drowning out real discrepancies during comparison?
- **Lightest lens:** What quick spot-check or simplified input reveals the handoff before investing in heavy tooling?
- **Clean restoration:** After fixing the earliest mismatch, did you restore every intentional difference and verify the final outcome?

## Warning Signs

- Guessing at late-stage causes or tuning final outputs before checking whether earlier handoffs are right.
- Letting one known intentional difference muddy every comparison and hide real errors underneath.
- Building elaborate diagnostic machinery before trying a quick spot-check on one intermediate step.

## Example

A multi-step analysis, recipe, or workflow produces a wrong final outcome compared to a reference, and the two intentionally differ on one final-stage preference.

- **Wrong:** Keeps tweaking late-stage choices against the final result while the intentional difference obscures what is actually wrong.
- **Right:** Temporarily aligns the intentional difference for diagnosis, spot-checks intermediate handoffs from earliest to latest to locate the first real divergence, fixes that step, and restores the user's intended preference before checking the final result.
- **Boundary:** If the exact failing step is already clear, fix it directly without stepping through the whole chain.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `isolate-intermediate-steps-20261229`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
