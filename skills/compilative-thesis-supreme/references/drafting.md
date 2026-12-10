# Drafting (compilative, qualitative, theoretical & analytical reports)

## 1. The cycle for every subsection

**Step A — Read.** Open the source hierarchy (`sources/matrix.md`), re-read the primary reading notes in `sources/notes/`, and open `analysis/synthesis-map.md` (plus `analysis/coding-log.md` and `analysis/evidence-trace.md` if qualitative). Do this even if the source was read in an earlier session.

**Step A.5 — Student raw-material brief (optional, high leverage).** Before drafting a synthesis, case-analysis, or Discussion subsection, ask the student (if not already supplied) for 3–5 rough bullets in their own words: a tension between two authors, a quote that stood out, a case contrast, or a limitation they noticed. Grounding the draft in the student's actual reading produces authentic voice without violating *Nothing invented*. If no bullets are supplied, proceed cleanly from verified notes and analysis files—never fabricate perspective or anecdotes.

**Step B — Write, in two stages.**

1. *Skeleton.* List the subsection's claims in order as short bullets, each paired with its evidence locator (source + printed page/section, or informant/document ID + line). If a claim has no evidence, cut it or mark it `[TO VERIFY: …]`.
2. *Prose.* Turn the skeleton into connected paragraphs. Insert formal citations in the chosen style while writing—never "later". Deliver **Thesis text** and **Evidence notes for review** separately.

### Student-only evidence notes

Label the two outputs **Thesis text** and **Evidence notes for review** (in the student's language). In chat, use two separate blocks. When editing local manuscript files, keep only thesis prose inside the files and give the notes separately.

| Sentence or assertion | Source / Corpus locator | Support, limit, or action needed |
|---|---|---|
| Shortest distinctive wording from the draft | Author (year), p. N / Document ID § / Informant ID, line N | Explain what the passage supports, whether it is primary or secondary, and where the evidence stops |

Keep review headings, internal file paths, trace IDs, and verification questions **out** of the manuscript and all final exports.

Draft in subsections of roughly 500–1000 words and update `progress.md` after each block.

---

## 2. Paragraph craft and prose revision pass

For the full editing contract, bilingual IT/EN anti-slop catalog, section-scale pattern audit, and discipline norms, read `references/academic-prose-and-anti-slop.md`.

- **One paragraph, one analytical point.** Use the approved structure. Even in an author-focused section, develop an analytical point and connect it to the comparative argument. Vary paragraph architecture across adjacent blocks (tension-first, comparison-first, evidence-first, short 2-sentence pivot) instead of repeating `generic opener → summary → didactic closer`.
- **Check paragraph openings in sequence** (`scripts/prose_audit.py <file> --first-sentences`) so they trace an argument, not a flat list of headings.
- **Link by content, not filler glue.** Cut mechanical sentence-initial transitions (`Inoltre`, `In questo contesto`, `Moreover`, `Furthermore`) whenever repeating the construct or picking up the prior sentence's claim carries the link naturally.
- **Keep one term per construct.** Never cycle synonyms (`governance` → `stewardship` → `oversight`) for stylistic variety when naming the same concept.
- **Write in the student's calibrated voice** (`voice-profile.md`, `references/voice-calibration.md`). Leave already clear student passages untouched and never inject synthetic quirks.
- **Run the meaning-conservation gate** before handing over any block: verify quotes, dates, secondary figures, citations, informative negations, modality, and scope survived intact. On local files, run `scripts/prose_audit.py` (and `--compare` after substantial rewrites).

---

## 3. Citations and quotes in the text

- Insert citations while writing each sentence, in the required style.
- Each citation supports a specific claim; do not stack five references behind a vague sentence.
- Distinguish what a source **reports/found**, what its authors **argue**, and what **you** infer or critique.
- Paraphrase by default; use verbatim quotes only when exact phrasing matters (definitions, primary historical/legal texts, telling qualitative excerpts), always with an exact page or transcript locator.
- Never present a secondary citation as primary: obtain the original or cite it transparently as secondary.
- Past tense for specific historical events, fieldwork, and what prior studies found; present tense for established conceptual arguments, primary-text analysis ("Kant argues…"), and your own thesis argument.

---

## 4. Chapter by chapter

### Core synthesis / thematic chapters (write first alongside Methodology)
- Organize by **analytical axes, debates, or conceptual mechanisms** from `analysis/synthesis-map.md`.
- For each theme: map convergence, map divergence, explain *why* sources disagree (context, definition, method, normative lens), and evaluate the strength of the evidence.
- Fairly steelman rival perspectives before critiquing them.

### Methodology / Corpus & Analytical Framework
- Explain **how and why** sources, cases, or informants were selected and excluded.
- In compilative theses: state databases, timeframe, inclusion/exclusion rules, and analytical criteria concisely so the synthesis is auditable.
- In qualitative/case-study theses: justify the design, selection logic, protocol, coding process, triangulation, reflexivity, and ethics/anonymization.

### Qualitative Findings / Case Analysis (if applicable)
- Present findings by **themes or cross-case dimensions**, anchored in traced excerpts and concrete corpus counts (`analysis/evidence-trace.md`).
- Include negative or disconfirming cases with the same care as confirming patterns.
- Keep informant/document evidence distinct from broader theoretical speculation (save wider synthesis for Discussion).

### Discussion
The chapter that answers **"So what?"**:
1. Open with a direct answer to the research question in plain, precise language.
2. Connect the main synthesis or qualitative findings back to the theoretical framework and rival views.
3. State theoretical, practical, or policy implications clearly—calibrated to what the corpus actually supports.
4. Dedicate an explicit subsection to **Limitations** (corpus boundaries, language/access limits, secondary-data caveats, qualitative transferability/positionality—never generic disclaimers).
5. Propose concrete directions for future research that follow directly from the identified gaps and limitations.

### Conclusions
Short and disciplined: the question, the central argument/answer, the contribution, and what follows. No new evidence or surprise citations. Label forward-looking speculation clearly.

### Introduction (write near the end)
Funnel: broad problem and why it matters → state of the debate → the unresolved tension or gap → this thesis's question, scope, and approach → main contribution → chapter map. Write it once the chapters exist so it promises exactly what is delivered.

### Abstract (write last)
Purpose/question, corpus or qualitative approach, core synthesis or findings, main conclusion. No citations, no undefined abbreviations, strictly within the word limit.

---

## 5. Calibrated epistemic language (non-experimental work)

Match the verb to what the evidence actually licenses:

| Evidence type | Appropriate language | Avoid |
|---|---|---|
| Consistent convergence across multiple independent primary/empirical studies | "consistently indicates", "converges on", "shows across multiple contexts" | "proves conclusively", "settles once and for all" |
| Single study, small qualitative sample, or single case study | "in the cases examined", "among the interviewees", "suggests a mechanism whereby", "illustrates" | "demonstrates universally", "causes across the industry" |
| Theoretical argument or normative critique | "contends", "implies under [assumption X]", "exposes a tension between" | "empirically confirms" |
| Secondary / grey literature or contested estimates | "according to [Institution, year]", "estimates vary between X and Y depending on definition" | stating a contested number as undisputed fact |

- Hedge **once**, where the uncertainty actually sits. Avoid stacked hedges (`could potentially appear to suggest`).
- Never use statistical "significant" / "significativo" for non-statistical importance—use `substantial`, `central`, `marked`, `rilevante`, `marcato`.

---

## 6. Continuity across sessions

- Update `progress.md` after every subsection.
- When closing a chapter, append a <=200-word summary to the chapter summary log (arguments made, terms defined, key cases/sources established, bridge to the next chapter).
- Re-read all chapter summaries and `study/framework.md` before starting the next chapter.
- Maintain a single list of `[TO VERIFY]` placeholders and clear all of them before Phase 7 ends.
