# Full project workflow

Use the relevant phase only. Paths are relative to the skill for resources and to the student project for work products. Setup applies to projects, not individual questions. Use existing decisions and obtain only missing inputs that affect the work.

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

1. **Hypotheses** — `references/question-and-hypotheses.md` (Part B): falsifiable, directional only when justified, specified at three levels (conceptual, operationalized, statistical), with a smallest effect size of interest and at least one rival explanation.
2. **Design and instrument** — `references/design-and-instrument.md`: design type, conditions, randomization, measures, scales, attention and manipulation checks, pilot.
3. **Sample and power** — `references/sample-and-power.md`: justified sample size, sensitivity curve, adjustments for dropout and multiple comparisons. Scripts in `scripts/`.
4. **Analysis plan and pre-registration** — `references/preregistration.md`: exact model for each hypothesis, decision rules, exclusions, contingencies, optional public registration.
5. **Ethics and privacy** — informed consent, anonymity, data retention, approval where required. Report only approvals actually obtained.

**Pre-collection lock (hard gate).** Apply only to new collection. Record justified inapplicable items (e.g. confirmatory hypotheses in a purely exploratory design). Resolve every applicable item before collection:

- [ ] final hypotheses confirmed by the user ("Is this the final hypothesis we are committing to?");
- [ ] one primary measure per hypothesis, defined and frozen;
- [ ] sample size calculated and realistic given the constraints;
- [ ] statistical model written out in full for every confirmatory hypothesis;
- [ ] exclusion and missing-data rules fixed;
- [ ] new or adapted instrument piloted where needed, or rationale recorded;
- [ ] ethics requirements satisfied;
- [ ] protocol seen by the supervisor.

If any applicable item is missing, stop and resolve it. If the reachable sample cannot detect the effect of interest, say so plainly and propose alternatives (within-subject design, fewer conditions, a more reliable measure, an openly exploratory study).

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
- **Step B — Writing.** Work in evidence-backed subsections, typically up to 500–1000 words each, with citations in the chosen style and the student's voice (`references/voice-calibration.md`). Before handing over a block, apply the layered prose revision pass and conservation check in `references/drafting.md` and `references/academic-prose-and-anti-slop.md` (run `scripts/prose_audit.py` with --profile quantitative for statistical passages on local manuscript files). Leave already clear student passages untouched. Group related subsections for review. Deliver manuscript prose and student-only evidence notes separately, with the exact source location for each substantive claim and any open checks.

Update `progress.md` after each subsection. When a chapter closes, append its summary (200 words at most: arguments made, terms defined, link to the next chapter). Re-read all chapter summaries before starting a new chapter.

### Phase 7 — Review and verification

Read `references/review-and-delivery.md` and `references/academic-prose-and-anti-slop.md`. In order: **macro** review (structure, first-sentence coherence, and argument skeleton), **Methods audit** with `references/methods-checklist.md`, **number tracing** (every value in the text compared against the output), **citation verification** (each citation exists, supports what is attributed to it, and appears in the bibliography, and vice versa), **micro** review (layered sweeps, section-scale naturalness audit, Italian/English anti-slop pass, voice drift check against `voice-profile.md`, preservation check via `scripts/prose_audit.py --compare`, language, terminology, formats). Match the requested intervention depth (detect-only report, minimal in-place line edit, or substantive rewrite). Close with a mock round of committee questions.

### Phase 8 — Delivery

Write the abstract last, generate the bibliography from citations used, and assemble the manuscript, declarations, and appendices in the required format. Keep student-only evidence notes outside every manuscript export. If the manuscript or official template is missing, provide a provisional handoff outline and state which inputs prevent final assembly. Show the student any outstanding checks before treating an export as final. Details in `references/review-and-delivery.md`.
