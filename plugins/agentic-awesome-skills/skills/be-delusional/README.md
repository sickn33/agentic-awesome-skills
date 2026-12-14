# Be delusional

A small skill from [Attention Heads](https://www.attentionheads.ai/?utm_source=github&utm_medium=readme&utm_campaign=skills). Give it any task or improvement idea and it cranks the target up by an order of magnitude—turning tame, incremental requests into bold, concrete, verifiable prompts.

Inspired by [Lauren Tan (@poteto)](https://x.com/poteto/status/2126754224843473374):

> your prompts should feel a little delusional
>
> - make this 100x faster
> - delete half the codebase without breaking anything
> - turn every bug we've ever fixed into a property test
> - find all implicit invariants, formally prove them or find counterexamples

## What it does

Before rewriting your prompt, it lays out four things:

1. **The tame ceiling** — What modest, local-minimum improvement your current prompt is implicitly settling for.
2. **The order-of-magnitude lever** — How to push the same axis by 10x–100x (quantitative leap, radical subtraction, total systematization, or exhaustive proof/counterexample).
3. **The hard invariant** — The non-negotiable guardrail that stops the aggressive target from cutting corners or breaking behavior.
4. **The proof bar** — The objective benchmark, test suite, diff metric, or ceiling proof that verifies success.

Then it rewrites your prompt to ask for exactly that, and stops so you can review it before running.

## Examples

```text
/be-delusional Speed up our CI test suite—it takes about 12 minutes right now.
```

```text
/be-delusional Clean up the legacy billing module so it's easier to maintain.
```

```text
/be-delusional Add regression tests for the race condition we just fixed in the queue worker.
```

## Install

Point your agent at the folder:

```text
Install the AI agent skill at https://github.com/DannyMac180/skills/tree/main/be-delusional
```

Or copy `be-delusional/` into your agent's skills directory (for Claude Code, `~/.claude/skills/`).
