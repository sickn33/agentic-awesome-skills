# Sources and licences

This skill extracts, generalizes, and compiles the bilingual prose-audit, anti-slop, and voice-calibration layer originally built for `experimental-thesis-supreme`. All upstream material reused here is MIT-licensed or consists of general linguistic/editorial principles distilled into original prose without verbatim upstream copying. Nothing here is an official product of the upstream authors, and they do not endorse this compilation.

## Upstream material

| Source | Author | Licence | What was taken | How |
|---|---|---|---|---|
| [`unslop-academic-writing`](https://github.com/KalarisLabs/research-agent-skills/tree/main/skills/unslop-academic-writing) | Kalaris Labs (Sayan Chowdhury) | MIT | Content-first `--claims` pre-pass, top-down revision hierarchy, English slop catalog, unsupported `significant(ly)` check, rhythm CV heuristics, zero-dependency linter design | Adapted and extended for bilingual (IT + EN) non-fiction prose in `references/prose-and-anti-slop.md` and `scripts/prose_audit.py` |
| [`avoid-ai-writing`](https://github.com/conorbronsdon/avoid-ai-writing) | Conor Bronsdon | MIT | Signals-not-verdicts framing, editing contract (`detect-only`, `line-edit`, `rewrite`), P0/P1/P2 tiers, protected regions, "never inject synthetic humanity" guardrails, 5-check skeleton audit, no-op discipline | Adapted in `SKILL.md`, `references/prose-and-anti-slop.md`, and `scripts/prose_audit.py` |
| [`scientific-manuscript-editor`](https://github.com/deathcats4/scientific-manuscript-editor) | deathcats4 | MIT | Functional protection, section-scale pattern audit (3+ paragraphs), function-first deletion & apparatus check, style-source priority contract, mechanical before/after preservation comparison | Adapted in `references/prose-and-anti-slop.md`, `references/voice-calibration.md`, and `scripts/prose_audit.py` (`--compare`) |
| [`boring-marketing-brand-voice`](https://github.com/boringmarketer/boring-marketing-skills) | Boring Marketing, LLC | MIT | Falsifiability rule (verbatim exhibits `E1..En`), generic-paste test, Calibration Test Loop, side-by-side Drift Check with 3+ tell clusters | Adapted in `references/voice-calibration.md` |
| [`beautiful-prose`](https://github.com/sickn33/agentic-awesome-skills/tree/main/skills/beautiful-prose) | Community (via AAS) | MIT | Concrete nouns and active verbs, sentence-length variation, cutting unearned triads and redundant symmetry | Selectively adapted in `references/prose-and-anti-slop.md` |
| [`claude-skill-scrittura-italiana`](https://github.com/hypnosdesign/claude-skill-scrittura-italiana) | hypnosdesign | CC BY-SA 4.0 | General linguistic principles and editorial methods only: conservation contract, first-sentence coherence, tema/rema hooks, Italian antilingua & calque taxonomy, Semantic Implication Test for bipolar parallelisms, observed-vs-requested voice separation, typographic precedence, zero-churn/author-veto | Distilled into original English prose and original examples; no verbatim upstream text copied |

## Licence

Distributed under the **MIT License**. This file is a summary, not legal advice.
