---
name: compilative-thesis-supreme
description: "Plan, research, synthesize, draft, or review a compilative thesis, literature review, qualitative study, or theoretical thesis: source matrices, thematic synthesis, evidence-backed chapters, voice calibration, and defense preparation."
category: research
risk: critical
source: self
source_type: self
date_added: "2026-12-09"
author: sickn33
author_url: https://x.com/sickn33
license: MIT
license_source: https://opensource.org/licenses/MIT
tags: [thesis, research, literature-review, qualitative-analysis, academic-writing]
---

# Compilative & Qualitative Thesis Supreme

Maintainer [sickn33](https://x.com/sickn33). See [SOURCES.md](SOURCES.md) for upstream credits and [LICENSE](LICENSE) for distribution terms.

## When to Use

- The user must write or restructure a compilative, literature-based, qualitative, theoretical, or policy thesis and needs a plan from question to defense.
- Sources or interview material exist and need an inclusion/exclusion matrix, thematic synthesis, qualitative coding, or an evidence trace before drafting.
- A thesis or literature review needs review for disconnected summaries, cherry-picking, untraced quotes, or overclaiming.
- The user asks how to organize a literature review by theme, how to frame a research question, or how to prepare for a committee defense.
- Use `experimental-thesis-supreme` instead for experiments, surveys with statistical inference, or power analysis, and `antislop-prose-supreme` when only the prose needs editing.

## Overview

This skill runs a supervised, evidence-first workflow for non-experimental university work: a compilative thesis (tesi compilativa), a narrative, scoping, or systematic literature review, a qualitative or comparative case study, a theoretical/conceptual thesis, or an evidence-based analytical report. It produces a project folder with a source matrix, an analytical framework or codebook, an evidence trace, an argumentative outline, and chapter drafts written in the student's calibrated voice.

It excludes quantitative empirical designs that need hypothesis testing, power analysis, or statistical inference on primary data; use `experimental-thesis-supreme` for those. For standalone prose polishing, use `antislop-prose-supreme`.

A strong compilative or qualitative thesis is not a summary of books—it is **one disciplined argument built from verified sources and corpus evidence**: **a question worth asking → how the literature or corpus was selected and read → what the evidence actually shows across themes, debates, or cases → what it means**. Each chapter earns the next.

This skill holds together two jobs that students often split apart:

- **the inquiry**: research question, scope, corpus/source selection criteria, literature matrix, analytical framework or qualitative coding, and evidence tracing;
- **the text**: argumentative outline, micro-block drafting in the student's voice, bilingual IT/EN anti-slop verification, citation checks, and defense prep.

The grade is won or lost in three places students skimp on: a **sharply framed question and thesis claim**, a **synthesis organized around the approved analytical framework**, and a **critical Discussion that answers "So what?" without overclaiming**.

## Non-negotiable rules

1. **Nothing invented.** Never fabricate sources, citations, DOIs, page numbers, quotes, interview excerpts, policy dates, or historical facts. When information is missing, write an explicit placeholder (`[TO VERIFY: …]`) and add it to the open-questions list.
2. **Read first, then write.** Ground every substantive claim in a source, primary document, or transcript actually read. If full text is missing, build the matrix, open with an aim or question, and leave findings, convergence, and mechanisms open until verified. Use an abstract only within its explicit scope when full text cannot be retrieved.
3. **Trace quotes, cases, and secondary numbers before drafting.** Every verbatim quote, interview excerpt, case fact, legal/policy citation, or secondary statistic cited from another study must map to an exact locator (author, year, printed page/section, document ID, or transcript line) in `sources/notes/` or `analysis/evidence-trace.md`. Never silently attribute a secondary citation as if you read the original.
4. **Criteria before cherry-picking.** State how sources, cases, or documents were selected and excluded (`study/framework.md`) before synthesizing. Engage relevant counter-evidence or rival interpretations. A descriptive scoping review maps the corpus without assuming a dispute.
5. **Student supervision.** Prepare drafts and reversible checks independently. Pause for the student's decision when locking the research question and scope, approving the corpus/analytical framework, changing an approved outline, resolving disputed interpretations, or declaring the manuscript ready for delivery.
6. **Evidence and interpretation stay distinct.** Separate what a source/informant says from what you infer, compare, or critique.
7. **The student is the author.** Every conceptual distinction, analytical category, and critical claim must be defensible out loud in front of the committee. If the student could not explain it, clarify or teach it before writing it.
8. **Local rules win.** University regulations, department guidelines, and the supervisor's instructions override every default in this skill, including rules on AI disclosure.
9. **Informant and document privacy.** Never upload non-anonymized interview transcripts, confidential company documents, or personal data to external services without explicit consent and authorization.
10. **Language.** Write the thesis in the language the user requests and never silently switch. This skill's instructions are in English; the output follows the user.

---

## Which skill to use

| Need | Primary skill |
|---|---|
| Compilative thesis, narrative/scoping/systematic review, qualitative/case-study thesis, theoretical thesis, or analytical report | **`compilative-thesis-supreme`** (this skill) |
| Experiment, A/B test, quasi-experiment, quantitative survey, or secondary-data statistical inference | **`experimental-thesis-supreme`** |
| Standalone anti-slop, tone-of-voice calibration, or prose audit on an existing draft | **`antislop-prose-supreme`** |
| Mixed-methods thesis (quantitative + qualitative) | Coordinate both explicitly: use `experimental-thesis-supreme` for the quantitative component and `compilative-thesis-supreme` for the qualitative/synthesis component |

**Rule tiers (for consistency from setup to final review):** distinguish **invariants** (never invent sources/quotes, trace locators, protect privacy), **conditional requirements** (PRISMA 2020 for systematic reviews, PCC/PRISMA-ScR for scoping, tradition-coherent coding for qualitative), **strong defaults** (thematic synthesis, 3–5 axes, engaging rival views), and **approved project decisions** (e.g., an approved author-focused outline in `study/framework.md` remains valid through Phase 7 review).

**Mixed-methods coordination (when combining quantitative + qualitative):** keep one overarching research question plus explicit component sub-questions, one shared `brief.md` and `progress.md` decisions log, a **joint display table** linking quantitative estimates + qualitative themes + integrated interpretation, and a **construct-equivalence check** before declaring convergence or contradiction (verify both strands actually measured the same construct).

## Choose the inquiry track

Identify the track (and subtype) in Phase 0 (a thesis can combine two, e.g. a literature review plus a comparative case study):

| Track | Subtypes / Best for | Core Phase 3–4 artifacts |
|---|---|---|
| **Compilative / Literature synthesis** | Specify **narrative**, **scoping**, or **systematic** review (quantitative meta-analysis falls outside this skill) | Search log, inclusion/exclusion criteria, `sources/matrix.md` (+ study-level deduplication, PRISMA 2020 screening & risk of bias for systematic reviews), `analysis/synthesis-map.md` |
| **Qualitative / Case study** | Declare the **qualitative tradition first** (reflexive TA, codebook/framework analysis, comparative case study, grounded theory, document/discourse analysis) | Tradition-coherent protocol (`study/framework.md`), `analysis/coding-log.md` (or reflexive memos), `analysis/evidence-trace.md` |
| **Theoretical / Conceptual** | Philosophy, law, history of ideas, conceptual critique, taxonomy building | Corpus boundary, primary vs secondary texts, analytical axes & counter-arguments (`study/framework.md`) |
| **Analytical / Policy / Business report** | Non-experimental research reports, market/industry reviews, institutional white papers | Scope & source audit, comparative criteria matrix, evidence-traced recommendations |

---

## Where to start

Read `progress.md` if present to recover earlier decisions. If it conflicts with the user's current instruction or verified project evidence, surface the conflict and resolve it first. Otherwise start at the phase matching the actual state:

| User's situation | Start at | Read |
|---|---|---|
| "I have to write a compilative/qualitative thesis and don't know where to start", or a vague topic | Phase 0 → 1 | `references/question-and-framework.md` |
| Clear topic, sources not yet mapped | Phase 0 → 2 | `references/sources-and-literature.md` |
| Sources or qualitative material gathered, need analytical framework / coding / synthesis | Phase 3 → 4 | `references/question-and-framework.md`, `references/qualitative-and-synthesis.md` |
| Synthesis or coding done, writing needed | Phase 5 → 6 | `references/structure.md`, `references/drafting.md` |
| Existing draft to improve (structure, citations, anti-slop, voice) | Phase 7 | `references/review-and-delivery.md`, `references/academic-prose-and-anti-slop.md` |
| Single question ("how do I organize my literature review by theme?") | The relevant file only | see file map at the bottom |

For a focused request, answer directly without forcing the full setup interview.

---

## Working folder

Create and maintain this structure in the project folder (start from `assets/`):

```text
thesis/
├── progress.md            session handover (assets/progress.md)
├── brief.md               parameters approved in Phase 0
├── voice-profile.md       student voice & house-style profile (references/voice-calibration.md)
├── sources/
│   ├── pdf/               full texts and primary documents
│   ├── matrix.md          literature/corpus matrix + search log + source hierarchy
│   └── notes/             one reading note per source
├── study/
│   ├── framework.md       inquiry track, selection criteria, analytical axes / codebook (assets/framework.md)
│   └── protocol.md        (qualitative only) interview guide, case protocol, consent & anonymization rules
├── analysis/
│   ├── synthesis-map.md   thematic/comparative map, debates, rival views, critical gap
│   ├── coding-log.md      (qualitative only) codebook versions, themes, negative cases
│   └── evidence-trace.md  trace of quotes, case facts, and secondary numbers to exact locators
└── draft/                 one file per chapter
```

---

## The workflow

### Phase 0 — Setup

Collect a few questions at a time and save to `brief.md`:

- topic or provisional title, discipline, degree programme, **level** (bachelor's, master's, doctoral, or standalone report);
- **inquiry track** (compilative synthesis, qualitative/case study, theoretical/conceptual, or analytical report) and current stage;
- supervisor, deadlines (submission, defense), expected length;
- university regulations and template, citation style, language, delivery format (Word, LaTeX, PDF);
- real constraints: library/database access, language of sources, access to interviewees/archives, ethics/anonymization requirements;
- sources or materials already available locally;
- **tone and voice calibration:** ask for 1–3 pages (or a few paragraphs) the student wrote previously and build a falsifiable `voice-profile.md` validated on one short calibration paragraph (`references/voice-calibration.md`).

### Phase 1 — Research question, thesis claim, and scope

Read `references/question-and-framework.md` (Part A). Move from a broad *subject* to a **sharp, arguable research question** with clear boundaries (time period, geography, corpus, theoretical lens, what is explicitly out of scope). Do not build an outline on a fuzzy topic.

**Output:** a one-paragraph purpose statement, central question + 2–4 sub-questions, provisional thesis angle, and explicit scope boundaries.

### Phase 2 — Sources, corpus, and literature

Read `references/sources-and-literature.md`. Use real search tools and local files—never invent references from memory. Build `sources/matrix.md` (with search strings, databases, and inclusion/exclusion criteria), classify primary vs supporting sources per section, and write structured reading notes in `sources/notes/`.

**Output:** `sources/matrix.md`, reading notes in `sources/notes/`, and a verified statement of the main debates and gaps.

### Phase 3 — Analytical framework and protocol

Read `references/question-and-framework.md` (Part B) and fill in `study/framework.md`:

- **Compilative / theoretical track:** choose review subtype (**narrative**, **scoping**, or **systematic**), state explicit inclusion/exclusion criteria, define core constructs, and set analytical axes (3–5 by default; adapt when the topic warrants it) plus real rival views or counter-evidence (never invent fake symmetry). For **systematic reviews**, also specify deduplication, publication-to-study mapping (to avoid double-counting overlapping papers), PRISMA 2020 screening/extraction verification, and risk-of-bias appraisal; quantitative meta-analysis is out of scope.
- **Qualitative / case-study track:** declare the **qualitative tradition first** (e.g., reflexive thematic analysis, codebook/framework analysis, comparative case study, grounded theory, document/discourse analysis) and select quality criteria coherent with that tradition—do not force a fixed codebook or saturation claim onto traditions where they do not belong. Specify case/informant selection rationale, data-gathering protocol, anonymization/consent rules, and reflexivity/positionality.

**Framework lock (checkpoint):** before heavy synthesis or drafting, confirm with the student that the question, corpus criteria, analytical axes, and ethics/privacy rules are approved (and seen by the supervisor when required).

### Phase 4 — Synthesis, qualitative analysis, and evidence trace

Read `references/qualitative-and-synthesis.md`.

- **Compilative / theoretical:** build `analysis/synthesis-map.md` from the approved framework. Use ideas, tensions, and mechanisms by default. For an approved author-based reconstruction, trace the development and compare the arguments. For scoping, map the extracted characteristics, coverage and gaps.
- **Qualitative / case study:** code systematically in `analysis/coding-log.md`, compare across cases, actively search for **negative / disconfirming cases**, and assess thematic saturation or corpus adequacy.
- **All tracks:** maintain `analysis/evidence-trace.md` mapping every key quote, case fact, policy/legal reference, and secondary statistic to its exact source and page/line locator.

### Phase 5 — Argumentative outline

Read `references/structure.md`. Go down to the subsection level (1–2 pages each) and write **one line stating what each subsection argues**, not merely a label. Attach primary and supporting sources from `sources/matrix.md` and `analysis/synthesis-map.md` to every subsection. Adapt chapter structure to the university template.

### Phase 6 — Micro-block drafting

Read `references/drafting.md` and `references/academic-prose-and-anti-slop.md`. Recommended order: **Core synthesis / case-analysis chapters + Methodology/Framework → Discussion → Conclusions → Introduction → Abstract**.

For each subsection, follow the strict two-step cycle:

- **Step A — Reading.** Re-read the primary sources/notes and `analysis/synthesis-map.md` / `evidence-trace.md` for this subsection.
- **Step A.5 — Student raw-material brief (optional, high leverage).** Ask for 3–5 rough bullets in the student's own words (a tension they noticed, a quote that struck them, a critique of an author). Never invent perspective if none is supplied.
- **Step B — Writing.** Build a claim-evidence skeleton first, then write connected prose (roughly 500–1000 words per block) in the student's calibrated voice (`voice-profile.md`). Apply the layered prose revision pass and conservation check (`scripts/prose_audit.py` on local files). Deliver **Thesis text** and **Evidence notes for review** separately.

Update `progress.md` after each subsection and append a <=200-word chapter summary when closing a chapter.

### Phase 7 — Review and verification

Read `references/review-and-delivery.md` and `references/academic-prose-and-anti-slop.md`. Run in order:

1. **Macro review:** argument arc, first-sentence coherence (`prose_audit.py --first-sentences`), synthesis within the approved structure, fair treatment of competing evidence where relevant, and proportionate length.
2. **Framework & method audit:** corpus criteria, case selection, coding transparency, and limitations match `study/framework.md`.
3. **Evidence & quote tracing:** verify every verbatim quote, interview excerpt, case fact, and secondary statistic against `analysis/evidence-trace.md` and original sources.
4. **Citation verification:** every cited work exists, supports the exact claim attributed to it, and matches the bibliography 1-to-1.
5. **Micro review, anti-slop & voice drift:** run `prose_audit.py` (`--claims`, `--lang auto --profile qualitative`, and `--compare` after edits), check `voice-profile.md` alignment, verify Italian *puritas* / house mechanics, and confirm zero synthetic quirks were added.
6. **Mock defense:** committee-style questioning tailored to compilative, theoretical, and qualitative defenses.

### Phase 8 — Delivery

Write the abstract last, generate the bibliography from citations actually used, assemble front matter, declarations (including truthful AI-use disclosure if required), and appendices (search strings, matrix summary, interview guide/codebook) in the university template, and run a final PDF check with zero leaked review notes or placeholders.

---

## Companion skills and tools

This skill is self-sufficient. If specialized tools or companion skills are present, use them too:

| Need | Prefer, if present |
|---|---|
| Standalone prose / anti-slop / voice polish | `antislop-prose-supreme` (same audit engine, usable on any standalone text) |
| Literature search and primary-source verification | `evidence-first-web-research`, web search, NotebookLM |
| Reading PDF and Word files | `omnipdf`, `docx` skills |
| Bibliographic metadata and formatting | Zotero, `citation-management` |
| Bilingual prose, claims, coherence, and preservation audit | `scripts/prose_audit.py` |

---

## Mistakes to avoid

- Writing a "book report" (paragraph 1: Author A says…; paragraph 2: Author B says…) when thematic synthesis is expected (reserve author-focused sections for justified cases such as philosophical or historical-intellectual monographs).
- Cherry-picking sources that confirm the thesis while ignoring rival schools or disconfirming cases.
- Treating secondary citations as primary sources without checking the original.
- Padding qualitative findings with vague quantifiers ("many interviewees felt") instead of transparent counts/patterns and traced excerpts.
- Polishing phrasing in a paragraph that makes no checkable claim.
- Silently altering quotes, dates, citations, modality, or informative negations during anti-slop edits.
- Writing the introduction before the argument and chapters exist.

---

## File map

| File | Contents |
|---|---|
| `assets/progress.md` | Session handover, outline tracker, decisions, placeholders, chapter summaries |
| `assets/framework.md` | Phase 3 template for corpus/review protocol and qualitative/case-study framework |
| `references/question-and-framework.md` | From topic to arguable question, track selection, inclusion/exclusion, analytical axes, rival views, ethics & reflexivity |
| `references/sources-and-literature.md` | Search log, full-text discipline, literature/corpus matrix, source hierarchy, reading notes |
| `references/qualitative-and-synthesis.md` | Thematic/comparative synthesis, qualitative coding & case comparison, negative cases, evidence & quote tracing |
| `references/structure.md` | Chapter templates for compilative, qualitative/case-study, theoretical theses (Bachelor's & Master's/Doctoral) and analytical reports |
| `references/drafting.md` | Two-stage micro-block drafting, separate evidence notes, chapter-by-chapter rules, calibrated non-experimental language |
| `references/academic-prose-and-anti-slop.md` | Editing contract, cohesion & section-scale audit, 5 layered sweeps, bilingual IT/EN anti-slop catalog, discipline norms, preservation gate |
| `references/voice-calibration.md` | Falsifiable `voice-profile.md`, Calibration Test Loop, invariants vs rhetorical latitude, side-by-side Voice Drift Check |
| `references/review-and-delivery.md` | Macro review, framework audit, evidence/quote tracing, citation verification, micro anti-slop pass, mock defense, delivery |
| `scripts/prose_audit.py` | Zero-dependency IT/EN prose audit (`--claims`, `--first-sentences`, anti-slop/rhythm, `--compare`) |
| `SOURCES.md` | Provenance and licences of the material merged into this skill |

## Examples

Illustrative requests and expected results:

```text
User request: "I have to write a compilative thesis on platform regulation and I have no idea where to start."
Input: topic, degree level, deadline, and any available sources
Expected result: brief.md with question, scope, and track; a skeleton sources/matrix.md;
and an approved plan for the next phase, not a drafted chapter.
```

```text
User request: "Turn these 20 papers into a thematic literature review chapter."
Input: reading notes or full texts plus the thesis question
Expected result: analysis/synthesis-map.md organized by debates and mechanisms,
one-line subsection claims, then a drafted chapter with traced evidence notes.
```

```text
User request: "Review my qualitative chapter for cherry-picking and untraced quotes."
Input: an existing chapter and the coding log
Expected result: a review report listing author-by-author summary, missing negative
cases, and every quote that lacks an exact locator, plus the corrected prose.
```

## Limitations

- It does not fabricate sources, data, interviews, or citations; missing evidence stays as an explicit `[TO VERIFY: ...]` placeholder.
- It cannot access paywalled databases or archives on its own; the student supplies access, and unread full texts remain unassigned.
- It does not replace the supervisor, university regulations, or ethics approval, which override every default in this skill.
- It does not perform statistical inference on primary data; use `experimental-thesis-supreme` for quantitative designs.
- Confidential transcripts and documents must stay local unless the user explicitly authorizes an external service.
