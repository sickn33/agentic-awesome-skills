---
name: be-delusional
description: "Rewrite a prompt around a measurable stretch goal, a hard constraint and a verification plan when the user asks to push a target 10x or 100x."
category: productivity
risk: safe
source: https://github.com/DannyMac180/skills/tree/d31bdc9679ff2e51677981c2d6781cf53669a4f0/be-delusional
source_repo: DannyMac180/skills
source_type: community
author: Dan McAteer
date_added: "2026-12-13"
license: MIT
license_source: https://github.com/DannyMac180/skills/blob/d31bdc9679ff2e51677981c2d6781cf53669a4f0/LICENSE
tags: [prompt-engineering, benchmarking]
---

# Be delusional

Inspired by [Lauren Tan (@poteto)](https://x.com/poteto/status/2126754224843473374):

> your prompts should feel a little delusional
>
> - make this 100x faster
> - delete half the codebase without breaking anything
> - turn every bug we've ever fixed into a property test
> - find all implicit invariants, formally prove them or find counterexamples

Incremental prompts get incremental work. Ask to "make this a bit faster" and
you get a minor tweak; ask to "make this 100x faster" and the target itself
forces profiling, algorithmic redesign, and deleting whole layers. Even landing
a third of the way to a 100x goal beats a 20% goal by an order of magnitude—as
long as the aggressive target is locked to an unbreakable invariant and a real
verification bar.

## When to Use

Use `/be-delusional` when someone explicitly asks for a more ambitious
version of a prompt. For general prompt structure, use `prompt-engineer`.
Keep routine edits and conservative fixes within their original scope.

## Examples

Input: `/be-delusional Speed up CI. It takes 12 minutes.`

A small cache tweak might save seconds. Aim for a tenfold reduction while
keeping every check. Compare equivalent runs to rule out skipped tests.

```text
Bring median CI time from 12 minutes to 72 seconds or less. Keep the same
runner budget, test inventory and failure criteria. Compare five cold runs
before and after on the same fixture. Report durations and test counts.
If the target is unreachable, time the critical path and show which
unavoidable step sets the lower bound.
```

## Limitations

Treat the target as a hypothesis. If a baseline is missing, specify how to
measure it. Never invent results. Use only authorized read-only context and
omit secrets. Rewriting grants no permission to run commands that change
state, spend money, delete files or publish anything.

## Input

The task is whatever follows `/be-delusional`. If nothing follows, use the
user's most recent request in this conversation. If there is none, ask for the
task in one line and stop.

If you are working inside a codebase or project, inspect the relevant files,
benchmarks, git history, or test suite briefly first so the upgraded target is
grounded in real numbers and real surfaces.

## Delusional, not reckless (or bloated)

- **Push the same axis by an order of magnitude; don't add scope.** Escalate
  speed, simplicity, coverage, reliability, cost, or rigor—never bolt on
  unrelated features or side quests.
- **Extreme target, ironclad invariant.** Every delusional prompt pairs an
  unreasonable goal with a non-negotiable guardrail ("without breaking any
  existing behavior", "zero regressions on the test suite", "prove it or
  produce a concrete counterexample"). Without the guardrail it's vandalism;
  with it, it's a forcing function.
- **Concrete and falsifiable, never vague.** Ban fluff like "make it
  world-class" or "dramatically improve." Use numbers (`10x`, `100x`, `50%`
  deleted, `0` remaining), universal quantifiers (`every`, `all`), or formal
  criteria.

## Steps

Before rewriting the prompt, answer four questions concisely and concretely:

1. **The tame ceiling.** What modest improvement is the current request
   implicitly settling for, and what local-minimum tweak would it invite?
2. **The order-of-magnitude lever.** Choose the sharpest escalation mode for
   this task (or combine two when they reinforce each other) and state the
   specific new target:
   - **10x–100x leap** — Push a measurable metric (latency, throughput, memory,
     cost, build time, bundle size, token usage) far past what tuning can reach.
   - **Radical subtraction** — Delete 50%+ of the code, config, dependencies,
     or workflow steps while preserving every required behavior.
   - **Total systematization** — Instead of fixing or testing one case, sweep
     the entire history or surface (every past bug in git log, every endpoint,
     every config flag) into permanent automated checks or property tests.
   - **Exhaustive proof or counterexample** — Instead of spot-checking edge
     cases, extract the implicit invariants and formally verify them, fuzz them,
     or surface concrete counterexamples.
3. **The hard invariant.** What must remain strictly true so the aggressive
   push cannot cheat by cutting corners, silently dropping edge cases, or
   breaking callers?
4. **The proof bar.** What objective measurement, test suite, diff stat, or
   counterexample search proves success? Also name the **honest floor**: if the
   full 10x–100x target hits a real physical, algorithmic, or architectural
   wall, what evidence proves the true ceiling so the agent stops with a
   verified win instead of faking it?

## Rewrite

Write the upgraded prompt in a single fenced block the user can copy or run
directly. Keep it punchy, direct, and in the user's voice. It must include:

- The order-of-magnitude target (concrete number or universal scope)
- The starting baseline or source of truth to measure from
- The hard invariant that cannot be violated
- The verification bar (and requirement to prove the true ceiling if the full
  target is impossible)

Stop after the rewrite. Offer in one line to run it now; don't start executing
unless the user says so.
