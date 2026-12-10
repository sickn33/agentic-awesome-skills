---
name: experimental-thesis-supreme
description: Plan or review a quantitative empirical thesis, from study design and sample size to reproducible analysis, evidence-backed chapters, and final verification.
category: data-ai
risk: critical
source: self
source_type: self
date_added: "2026-12-08"
author: sickn33
author_url: https://x.com/sickn33
license: CC-BY-NC-4.0
license_source: https://creativecommons.org/licenses/by-nc/4.0/
tags: [thesis, research, statistics, academic-writing]
---

# Experimental Thesis Supreme

Maintainer and compilation author [sickn33](https://x.com/sickn33). See [SOURCES.md](SOURCES.md) for upstream credits and [LICENSE](LICENSE) for noncommercial distribution terms.

## When to Use

Use for a quantitative empirical thesis, including a randomized experiment, quasi-experiment, observational survey or secondary-data study. Start with the student’s actual stage and read the matching reference.

## Overview

An experimental thesis is one argument carried across chapters: **a question worth asking → what is and isn't known → how you investigated it → what you found → what it means**. Each chapter earns the next.

This skill holds together two jobs that are usually handled separately and therefore end up contradicting each other:

- **the study**: hypotheses, design, instrument, sample, analysis plan, data, analysis;
- **the text**: sources, outline, drafting, review, delivery.

The grade is won or lost in three places students skimp on: a **sharply defined purpose**, a **Methods chapter that justifies every choice**, and a **Discussion that answers "So what?"**

## Non-negotiable rules

1. **Nothing invented.** Never fabricate sources, citations, DOIs, data, results, numbers, ethics approvals, or registrations. When information is missing, write an explicit placeholder (`[TO VERIFY: …]`) and add it to the open-questions list.
2. **Trace results before drafting.** Match each value and claim to the named outcome, unit, comparison or model, and a specific location in verified analysis output. An unlabeled statistic stays unassigned. Naming the primary outcome elsewhere in the request or protocol does not identify the row. When a correction identifies only one value, verify that the other values belong to the same row before using them. Keep all unverified values in a separate verification list. Use empty placeholders for them and for any conclusions they support, including direction and significance. Never present simulated data as collected. Read the number log guidance in `references/analysis-and-results.md` before drafting or interpreting results supplied as notes or excerpts.
3. **Read first, then write.** Ground substantive literature claims in the source you actually read. If access is missing, provide a matrix, questions, or an aim-based opening. Leave convergence, findings, and mechanisms open until verified. Use an abstract only within its explicit scope when full text cannot be retrieved.
4. **Record decisions before exposure to relevant results.** For new studies, fix hypotheses, primary measures, sample size and analysis before collection. For existing data, record what already exists and what the team has already seen.
5. **Student supervision.** Prepare drafts and reversible checks independently. Pause for the student's decision when committing the study protocol before collection, resolving disputed data or sources, changing an approved scope, or declaring the manuscript ready for delivery. Present the decision, evidence, and recommendation together. Group routine review into meaningful batches.
6. **Results and interpretation live in different chapters.** Results reports; Discussion interprets.
7. **The student is the author.** Every methodological choice must be defensible out loud in front of the committee. If the student could not explain it, simplify it or teach it before writing it.
8. **Local rules win.** University regulations, department guidelines, and the supervisor's instructions override every default in this skill, including on the use of AI tools: check what is allowed and what must be disclosed.
9. **Participant data is protected.** No personal or non-anonymized data to external services without consent and authorization. Ask before uploading the thesis or the data to any third-party service.
10. **Language.** Write the thesis in the language the user requests and never silently switch. This skill's instructions are in English; the output follows the user.

## Which skill to use

| Need | Primary skill |
|---|---|
| Experiment, A/B test, quasi-experiment, quantitative survey, or secondary-data inference | **`experimental-thesis-supreme`** (this skill) |
| Compilative thesis, narrative/scoping/systematic literature review, theoretical thesis, or qualitative/case-study thesis | **`compilative-thesis-supreme`** |
| Standalone anti-slop, tone-of-voice calibration, or prose audit on an existing draft | **`antislop-prose-supreme`** |
| Mixed-methods thesis (quantitative + qualitative) | Coordinate both tracks explicitly: use `experimental-thesis-supreme` for the quantitative component and `compilative-thesis-supreme` for the qualitative/synthesis component |

**Mixed-methods coordination (when combining quantitative + qualitative):** keep one overarching question plus component sub-questions, one shared `brief.md` and `progress.md` decisions log, a **joint display table** linking quantitative estimates + qualitative themes + integrated interpretation, and a **construct-equivalence check** before declaring a contradiction between strands.

## Where to start

Read `progress.md` if present to recover earlier decisions. If it conflicts with the user's current instruction or verified project evidence, surface the conflict and resolve it before carrying the affected decision forward. Otherwise start at the phase that matches the actual state.

| User's situation | Start at | Read |
|---|---|---|
| "I have to write a thesis and don't know where to start", or a vague topic | Phase 0 → 1 | `references/question-and-hypotheses.md` |
| Clear topic, study not yet designed | Phase 0 → 2 → 3 | `references/sources-and-literature.md`, then the protocol files |
| Study designed, data not yet collected | Phase 3 (protocol audit) | `references/preregistration.md` |
| **Data already collected** | Phase 3 for existing data → 4 | `references/preregistration.md`, `references/analysis-and-results.md` |
| Analyses done, writing needed | Phase 5 → 6 | `references/structure.md`, `references/drafting.md` |
| Existing draft to improve | Phase 7 | `references/review-and-delivery.md` |
| Single question ("how many participants do I need?") | The relevant file only | see file map at the bottom |

For a focused request, answer directly. If one fact blocks the requested conclusion, ask one focused question for it and provide a safe conditional draft or template. List any remaining inputs as verification items instead of repeating the full setup interview. A purely compilative thesis can receive ordinary scoping help. If it changes to an empirical study, enter only the relevant phase.

**Results without verified output.** Report the gap in the evidence notes. If the student asks for a fill-in template, use a blank marker such as `[TO VERIFY: analysis population, estimate, interval, and test from the output]`. Quote unverified numbers only in the notes. Before sending, check the thesis-ready block contains neither those numbers nor a verdict based on them. Avoid inferring power from sample size alone.

**Existing data.** Log when the data existed, access and prior exposure to relevant results. Register a still-prospective analysis when justified and disclose prior knowledge (see `references/preregistration.md`). Label result-informed analyses exploratory. For fixed N, use sensitivity or precision analysis at the achieved N. Avoid observed power.

## Working folder

Create this structure in the project folder and maintain it. Start from the templates in `assets/`.

```text
thesis/
├── progress.md            session handover (assets/progress.md)
├── brief.md               parameters approved in Phase 0
├── voice-profile.md       optional student voice & house-style profile (references/voice-calibration.md)
├── sources/
│   ├── pdf/               full texts
│   ├── matrix.md          literature matrix + source hierarchy
│   └── notes/             one reading note per source
├── study/
│   ├── protocol.md        hypotheses, design, measures, sample, analysis plan (assets/protocol.md)
│   ├── instrument.md      questionnaire and stimuli, word for word
│   └── deviations.md      every departure from the protocol
├── data/
│   ├── raw/               never modified
│   └── clean/             produced only by scripts
├── analysis/
│   ├── scripts/           from raw data to tables and figures
│   └── output/            the only source of numbers that enter the text
└── draft/                 one file per chapter
```

## The workflow

### Phase 0 — Setup

Collect, a few questions at a time, and save to `brief.md`:

- topic or provisional title, discipline, degree programme, **level** (bachelor's, master's, doctoral);
- **state of the study**: to be designed, designed, collecting, data collected, analyses done;
- supervisor, deadlines (submission, defense), expected length;
- university regulations and template, citation style, thesis language, delivery format (Word, LaTeX, PDF);
- real constraints: time, budget, access to participants, collection platform, analysis software the student can actually use;
- the university's ethics and privacy requirements (ethics committee, informed consent, data handling);
- sources and files already available locally;
- **tone and voice calibration**: ask for 1–3 pages (or a few paragraphs) the student wrote previously, separate observed habits from requested thesis preferences, and build a falsifiable `voice-profile.md` validated on one short calibration paragraph (`references/voice-calibration.md`).

Where possible, read one or two earlier theses supervised by the same person: they calibrate expectations and format better than any general rule.

**Review:** summarize the brief, marking unresolved choices separately from assumptions that allow provisional work.

### Phase 1 — Research question and purpose

Read `references/question-and-hypotheses.md` (Part A). Move the user from a *subject* to a *researchable question*: the question, the gap, who benefits, feasibility under the Phase 0 constraints. Do not propose an outline on a topic that is still fuzzy.

**Output:** a one-paragraph purpose statement, the question with any sub-questions, and a note on significance and scope.

### Phase 2 — Sources and literature

Read `references/sources-and-literature.md`. Find real sources, download full texts, build the **literature matrix** and the **source hierarchy** (primary or supporting, per section, with reading scope). Also look for *methodological* sources: validated scales, studies with similar designs, previously estimated effects to inform the power analysis.

**Output:** `sources/matrix.md`, notes in `sources/notes/`, and a one-sentence statement of the evidence gap once supported by the reading.

### Phase 3 — Hypotheses and study protocol

This is the phase that makes a thesis empirical and auditable. **First route by study design** so only applicable rules are enforced:

- **Randomized experiment / A/B test:** full protocol (randomization unit, conditions, manipulation/attention checks, intent-to-treat vs mechanism interpretation).
- **Quasi-experiment:** skip random assignment; foreground identification strategy, pre-treatment comparability, baseline balance, and threats to internal validity.
- **Observational survey:** skip treatment/manipulation checks; foreground sampling frame, non-response bias, construct measurement, confounding controls, and non-causal language.
- **Secondary / archival quantitative data:** skip primary recruitment and piloting; work in retrospective/secondary mode (data provenance, variable construction, sensitivity analysis, and explicit disclosure that data pre-existed the plan).

Fill in `study/protocol.md` one block at a time:

1. **Hypotheses** — `references/question-and-hypotheses.md` (Part B): falsifiable, directional, specified at three levels (conceptual, operationalized, statistical), with a smallest effect size of interest and at least one rival explanation.
2. **Design and instrument** — `references/design-and-instrument.md`: design type, conditions, randomization, measures, scales, attention and manipulation checks, pilot.
3. **Sample and power** — `references/sample-and-power.md`: justified sample size, sensitivity curve, adjustments for dropout and multiple comparisons. Scripts in `scripts/`.
4. **Analysis plan and pre-registration** — `references/preregistration.md`: exact model for each hypothesis, decision rules, exclusions, contingencies, optional public registration.
5. **Ethics and privacy** — informed consent, anonymity, data retention, approval where required. Report only approvals actually obtained.

**Protocol lock.** Confirm the applicable items before new data collection or a planned analysis of existing data. Record why a field is inapplicable.

- [ ] final hypotheses confirmed by the user ("Is this the final hypothesis we are committing to?");
- [ ] one primary measure per hypothesis, defined and frozen;
- [ ] new sample size justified, or existing sample construction and precision or sensitivity documented;
- [ ] statistical model written out in full for every confirmatory hypothesis;
- [ ] exclusion and missing-data rules fixed;
- [ ] newly developed instrument piloted where appropriate, or existing measures and provenance documented;
- [ ] ethics requirements satisfied;
- [ ] protocol seen by the supervisor.

If any item is missing, stop and resolve it. If the reachable sample cannot detect the effect of interest, say so plainly and propose alternatives (within-subject design, fewer conditions, a more reliable measure, an openly exploratory study).

### Phase 4 — Collection and analysis

The student collects the data. During collection: no peeking at results to decide when to stop, no changes to conditions or measures, a log of external events and of every departure in `study/deviations.md`.

Then read `references/analysis-and-results.md`: data quality audit, participant flow, assumption checks, confirmatory analyses **exactly as planned**, robustness, exploratory analyses labelled as such. For new analyses, use reproducible scripts or saved software syntax in `analysis/scripts/`. For existing outputs, verify the analysis procedure and source locations before drafting.

**Output:** tables and figures in `analysis/output/`, plus a record of the source location and procedure for each reported result. **Checkpoint:** present the results to the user without embellishment, including null results and results that contradict the hypotheses.

### Phase 5 — Outline

Read `references/structure.md`. Go down to the subsection level (the one-to-two-page unit) and write for each **one line on what it argues**, not just its title. Map sources to sections. Adapt chapter names and order to the university template.

**Review:** use an approved or existing outline if available. A focused draft can proceed against a provisional outline. Confirm material changes to chapter structure or thesis scope with the student.

### Phase 6 — Micro-block drafting

Read `references/drafting.md` and `references/academic-prose-and-anti-slop.md`. Recommended order: **Methods → Results → Theoretical framework and literature review → Discussion → Conclusions → Introduction → Abstract**. Methods and Results come first because they derive from a protocol and outputs that are already fixed.

For each subsection, a strict two-step cycle:

- **Step A — Reading.** Consult the source hierarchy; read primary sources in full and supporting sources within their stated scope; update the reading notes. For Methods and Results the "sources" are `study/protocol.md`, `study/deviations.md`, and `analysis/output/`.
- **Step B — Writing.** Work in evidence-backed subsections, typically up to 500–1000 words each, with citations in the chosen style and the student's voice (`references/voice-calibration.md`). Before handing over a block, apply the layered prose revision pass and conservation check in `references/drafting.md` and `references/academic-prose-and-anti-slop.md` (run `scripts/prose_audit.py` on local manuscript files). Leave already clear student passages untouched. Group related subsections for review. Deliver manuscript prose and student-only evidence notes separately, with the exact source location for each substantive claim and any open checks.

Update `progress.md` after each subsection. When a chapter closes, append its summary (200 words at most: arguments made, terms defined, link to the next chapter). Re-read all chapter summaries before starting a new chapter.

### Phase 7 — Review and verification

Read `references/review-and-delivery.md` and `references/academic-prose-and-anti-slop.md`. In order: **macro** review (structure, first-sentence coherence, and argument skeleton), **Methods audit** with `references/methods-checklist.md`, **number tracing** (every value in the text compared against the output), **citation verification** (each citation exists, supports what is attributed to it, and appears in the bibliography, and vice versa), **micro** review (layered sweeps, section-scale naturalness audit, Italian/English anti-slop pass, voice drift check against `voice-profile.md`, preservation check via `scripts/prose_audit.py --compare`, language, terminology, formats). Match the requested intervention depth (detect-only report, minimal in-place line edit, or substantive rewrite). Close with a mock round of committee questions.

### Phase 8 — Delivery

Write the abstract last, generate the bibliography from citations used, and assemble the manuscript, declarations, and appendices in the required format. Keep student-only evidence notes outside every manuscript export. If the manuscript or official template is missing, provide a provisional handoff outline and state which inputs prevent final assembly. Show the student any outstanding checks before treating an export as final. Details in `references/review-and-delivery.md`.

## Companion skills and tools

This skill is self-sufficient. If specialized tools are available in the environment, use them too; if they are not, proceed with the reference files and state what you could not do.

| Need | Prefer, if present |
|---|---|
| Literature search and verification against primary sources | `evidence-first-web-research`, `papers-skill`, web search, NotebookLM |
| Reading PDF and Word files | `omnipdf` (preferred for PDFs), `docx` skills (e.g. `gen-tesi-docx-official`) |
| Bibliographic metadata and formatting | `citation-management`, Zotero |
| Final citation check | `verify-citations` (sends the document to an external service: ask for consent first) |
| Power and sample size | `scripts/power.py`, `scripts/simulate_power.py` |
| Bilingual prose, claims, coherence, and preservation audit | `scripts/prose_audit.py` |
| Statistical models in Python | `statsmodels` |
| Final assembly | `omnipdf` (PDF), `docx` skills (Word) |

## Mistakes to avoid

- A fuzzy purpose: everything downstream inherits the flaw.
- A literature review that lists summaries author by author instead of synthesizing by idea.
- Hypotheses written or "adjusted" after seeing the data.
- A sample size chosen by feel, or justified afterwards with observed power.
- Stopping collection when the result "looks good".
- Interpretation in the Results chapter; a Discussion that restates results.
- "Not significant" read as "no effect".
- Causal language for correlational data.
- Methods described but not justified.
- Limitations missing or buried.
- Writing the introduction first.
- Resuming work without reading `progress.md`.
- Polishing phrasing in a paragraph that makes no checkable claim.
- Silently altering numbers, modality, scope, or informative negations during style edits.
- Replacing AI templates with synthetic "human" quirks instead of preserving the student's voice.

## File map

| File | Contents |
|---|---|
| `references/question-and-hypotheses.md` | From purpose to question; falsifiable hypotheses, estimand, smallest effect size of interest, hypothesis levels and tiers |
| `references/design-and-instrument.md` | Choosing the design, randomization, validity, question and scale construction, checks, piloting, ethics |
| `references/sample-and-power.md` | Sample size justification, choosing the effect size, running the scripts, adjustments, reporting template |
| `references/power-closed-form-recipes.md` | Per-test arguments and solver details for `scripts/power.py` |
| `references/power-simulation.md` | Monte Carlo power for complex designs with `scripts/simulate_power.py` |
| `references/power-effect-sizes.md` | Effect size benchmarks and conversions |
| `references/preregistration.md` | Analysis plan, decision rules, contingencies, registries, handling deviations |
| `references/sources-and-literature.md` | Search, full texts, matrix, hierarchy, reading notes |
| `references/structure.md` | Chapter templates for bachelor's and for master's/doctoral theses |
| `references/drafting.md` | Writing rules per chapter, paragraph craft, citations, hedging |
| `references/academic-prose-and-anti-slop.md` | Editing contract, cohesion and section-scale audit, layered sweeps, Italian/English anti-slop catalog, discipline norms, preservation gate |
| `references/voice-calibration.md` | Falsifiable student voice profile, calibration loop, style-source priority, voice drift checks |
| `references/analysis-and-results.md` | Data quality, participant flow, analyses, statistical reporting, tables and figures |
| `references/methods-checklist.md` | Reporting checklist for the Methods chapter |
| `references/review-and-delivery.md` | Macro and micro review, number tracing, citations, assembly, defense |
| `scripts/prose_audit.py` | Zero-dependency IT/EN prose audit (`--claims`, `--first-sentences`, anti-slop/rhythm, `--compare`) |
| `SOURCES.md` | Provenance and licences of the material merged into this skill |

## Examples

```text
Request: Review my A/B thesis results from these unlabeled SPSS numbers.
Input: Thesis protocol and an excerpt with no outcome or model labels.
Expected: Ask for the identified output row, provide an empty Results template,
and keep each unverified statistic and interpretation out of the draft.
```

## Limitations

- Literature-only theses and qualitative-only analysis fall outside the empirical workflow.
- Partial statistical output can leave the outcome, analysis population, and model unresolved.
- The student confirms substantive decisions and verifies that the institution allows the proposed assistance.
- Review feedback and prose heuristics do not validate research compliance or replace statistical review.
