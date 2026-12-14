# Sources and licences

This skill adapts the non-experimental architecture, source-discipline workflow, voice calibration, and bilingual anti-slop engine originally developed for `experimental-thesis-supreme` to compilative theses, literature syntheses, qualitative/case-study theses, theoretical theses, and analytical reports. Unlike `experimental-thesis-supreme`, it excludes quantitative Open Science Skills protocols (`CC BY-NC 4.0`) and is distributed under the **MIT License**. Nothing here is an official product of the upstream authors, and they do not endorse this compilation.

## Upstream material

| Source | Author | Licence | What was taken | How |
|---|---|---|---|---|
| [`thesis-writing`](https://github.com/santifs/thesis-writing-skill) | santifs | MIT | Thesis-as-one-argument framing, purpose definition, chapter templates by level, writing rules, macro/micro review checklist | Adapted for compilative, qualitative, and theoretical tracks in `SKILL.md`, `references/question-and-framework.md`, `references/structure.md`, `references/drafting.md`, `references/review-and-delivery.md` |
| [`unslop-academic-writing`](https://github.com/KalarisLabs/research-agent-skills/tree/main/skills/unslop-academic-writing) | Kalaris Labs (Sayan Chowdhury) | MIT | Content-first `--claims` pre-pass, top-down revision hierarchy, English slop catalog, unsupported `significant(ly)` check, rhythm CV heuristics, zero-dependency linter design | Adapted in `references/academic-prose-and-anti-slop.md` and `scripts/prose_audit.py` |
| [`avoid-ai-writing`](https://github.com/conorbronsdon/avoid-ai-writing) | Conor Bronsdon | MIT | Signals-not-verdicts framing, editing contract, P0/P1/P2 tiers, protected regions, synthetic-humanity guardrails, 5-check skeleton audit | Adapted in `references/academic-prose-and-anti-slop.md`, `references/review-and-delivery.md`, and `scripts/prose_audit.py` |
| [`scientific-manuscript-editor`](https://github.com/deathcats4/scientific-manuscript-editor) | deathcats4 | MIT | Functional protection, section-scale pattern audit, function-first deletion, style-source priority, mechanical before/after preservation comparison | Adapted in `references/academic-prose-and-anti-slop.md`, `references/voice-calibration.md`, and `scripts/prose_audit.py` (`--compare`) |
| [`boring-marketing-brand-voice`](https://github.com/boringmarketer/boring-marketing-skills) | Boring Marketing, LLC | MIT | Falsifiable voice profiles (`E1..En`), generic-paste test, Calibration Test Loop, side-by-side Drift Check | Adapted in `references/voice-calibration.md` |
| [`beautiful-prose`](https://github.com/sickn33/agentic-awesome-skills/tree/main/skills/beautiful-prose) | Community (via AAS) | MIT | Concrete nouns and active verbs, sentence-length variation, cutting unearned triads | Selectively adapted in `references/academic-prose-and-anti-slop.md` |
| [`claude-skill-scrittura-italiana`](https://github.com/hypnosdesign/claude-skill-scrittura-italiana) | hypnosdesign | CC BY-SA 4.0 | General linguistic principles and editorial methods only (conservation contract, first-sentence coherence, tema/rema hooks, Italian antilingua & calque taxonomy, Semantic Implication Test, typographic precedence, zero-churn) | Distilled into original English prose and original examples; no verbatim upstream text copied |

## Licence

Distributed under the **MIT License**. This file is a summary, not legal advice.
