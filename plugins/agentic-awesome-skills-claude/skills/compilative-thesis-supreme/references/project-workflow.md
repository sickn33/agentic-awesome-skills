# Full project workflow

Use the relevant phase only. Paths are relative to the skill for resources and to the student project for work products. Setup applies to projects, not individual questions. Use existing decisions and obtain only missing inputs that affect the work.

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

- **Compilative / theoretical track:** choose a subtype (narrative, scoping or systematic) only if conducting a review. For conceptual inquiry define the corpus and interpretive method. In both cases, state explicit inclusion/exclusion criteria, define core constructs, and set analytical axes (3–5 by default; adapt when the topic warrants it) plus real rival views or counter-evidence (never invent fake symmetry). For **systematic reviews**, also specify deduplication, publication-to-study mapping (to avoid double-counting overlapping papers), screening procedures, extraction checks, and risk-of-bias appraisal. Use PRISMA 2020 to report these methods and the flow of records; quantitative meta-analysis is out of scope.
- **Qualitative / case-study track:** declare the **qualitative tradition first** (e.g., reflexive thematic analysis, codebook/framework analysis, comparative case study, grounded theory, document/discourse analysis) and select quality criteria coherent with that tradition—do not force a fixed codebook or saturation claim onto traditions where they do not belong. Specify case/informant selection rationale, data-gathering protocol, anonymization/consent rules, and reflexivity/positionality.

**Framework lock (checkpoint):** before heavy synthesis or drafting, confirm with the student that the question, corpus criteria, analytical axes, and ethics/privacy rules are approved (and seen by the supervisor when required).

### Phase 4 — Synthesis, qualitative analysis, and evidence trace

Read `references/qualitative-and-synthesis.md`.

- **Compilative / theoretical:** build `analysis/synthesis-map.md` organizing the field by **ideas, tensions, and mechanisms**—use author order only for a justified, approved structure with cross-text analysis. Map consensus, divergence, methodological/contextual reasons for disagreement, and the critical gap.
- **Qualitative / case study:** code systematically in `analysis/coding-log.md`, compare across cases, actively search for **negative / disconfirming cases**, and assess corpus adequacy using saturation only if the tradition warrants it.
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

1. **Macro review:** argument arc, first-sentence coherence (`prose_audit.py --first-sentences`), thematic synthesis (allow approved author-focused structures with analytical progression), fair treatment of rival views, and proportionate length.
2. **Framework & method audit:** corpus criteria, case selection, coding transparency, and limitations match `study/framework.md`.
3. **Evidence & quote tracing:** verify every verbatim quote, interview excerpt, case fact, and secondary statistic against `analysis/evidence-trace.md` and original sources.
4. **Citation verification:** every cited work exists, supports the exact claim attributed to it, and matches the bibliography 1-to-1.
5. **Micro review, anti-slop & voice drift:** run `prose_audit.py` (`--claims`, `--lang auto --profile qualitative`, and `--compare` after edits), check `voice-profile.md` alignment, verify Italian *puritas* / house mechanics, and confirm zero synthetic quirks were added.
6. **Mock defense:** committee-style questioning tailored to compilative, theoretical, and qualitative defenses.

### Phase 8 — Delivery

Write the abstract last, generate the bibliography from citations actually used, assemble front matter, declarations (including truthful AI-use disclosure if required), and appendices (search strings, matrix summary, interview guide/codebook) in the university template, and run a final PDF check with zero leaked review notes or placeholders.
