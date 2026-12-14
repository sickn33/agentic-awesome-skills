# Synthesis, qualitative analysis, and evidence tracing

This guide covers Phase 4 across all non-experimental tracks: turning a verified corpus (`sources/matrix.md`, `sources/notes/`, transcripts, or case files) into a structured analytical map before drafting.

---

## Part A — Compilative and theoretical synthesis (`analysis/synthesis-map.md`)

A compilative thesis earns top marks when it **reorganizes existing knowledge into a clearer analytical structure**, not when it summarizes twenty sources in sequence.

### 1. Build the synthesis map by analytical axis

Create `analysis/synthesis-map.md` using the axes from `study/framework.md`:

| Axis / Debate | Position / School A (with sources) | Position / School B (with sources) | Underlying reason for divergence | Evidence strength & limits | Synthesis takeaway |
|---|---|---|---|---|---|
| A1 | | | | | |

### 2. Five synthesis moves that beat author-by-author summaries

1. **Taxonomy / typology:** group approaches by mechanism, governance model, or theoretical premise—and justify the grouping criteria.
2. **Conceptual genealogy:** trace how a concept evolved across periods or disciplines, marking genuine turning points rather than listing dates.
3. **Structured comparison:** compare frameworks, jurisdictions, policies, or business models across identical dimensions so absences become visible.
4. **Methodological / contextual critique:** explain *why* two reputable studies reach opposite conclusions (different definitions, institutional contexts, time windows, or data sources).
5. **Steelmanning rival views:** articulate the strongest version of the counter-argument before evaluating its limits.

### 3. Systematic review safeguards (when track = `systematic`)

Before synthesizing across included papers:

1. **Record deduplication & screening counts:** log identified records, duplicates removed, title/abstract exclusions, and full-text exclusions with reasons (PRISMA 2020 flow).
2. **Publication-to-study mapping:** assign a shared `Study ID` when multiple publications report the same study (e.g., a conference paper and its journal extension). Give distinct studies separate IDs even when they use the same cohort or dataset. Record known or suspected sample overlap and account for that dependence in the synthesis.
3. **Risk-of-bias & extraction check:** record study-level quality/bias appraisals alongside findings so low-credibility studies do not carry equal weight in the synthesis.

---

## Part B — Qualitative analysis and case studies (`analysis/coding-log.md`)

Match the analytic procedure to the **qualitative tradition** declared in `study/framework.md`. Do not force a rigid codebook or saturation claim onto traditions where they are methodologically incoherent (e.g., reflexive thematic analysis).

### 1. Transparent analytic workflow

1. **Familiarization:** read the full corpus before locking codes or themes; write brief analytic memos on initial patterns and surprises.
2. **Codebook or reflexive memo discipline:**
   - For **codebook / framework / hybrid analyses**, record each code in `analysis/coding-log.md` with: code name & parent theme, inclusion definition, exclusion boundary, anchor quote (verbatim excerpt + informant/document ID + locator), and versioned revisions (`v1 → v2`) with rationale.
   - For **reflexive thematic analysis**, log recursive code/theme evolution and reflexive decisions in analytic memos rather than enforcing a static codebook.
3. **Cross-case comparison (for multiple cases):** build a case-by-theme matrix so every case is examined on the same dimensions—avoid describing Case A in detail and Case B only through anecdotes.
4. **Negative-case analysis:** actively search for informants, documents, or events that contradict your emerging theme. Either refine the theme's boundary condition or report the exception openly.
5. **Corpus adequacy:** justify adequacy transparently in the terms of the declared tradition (e.g., information power, complete institutional archive, comparative case coverage, or theoretical saturation where applicable)—never overgeneralize a purposive qualitative sample to an entire population.

### 2. Precision without fake quantification

Avoid vague verbal inflation ("almost all interviewees felt", "a huge number of documents showed"). Instead:
- State exact corpus counts when small and concrete (`in 6 of 9 interviews`, `across 4 of the 5 municipal plans reviewed`), **or** describe the analytical pattern without implying statistical prevalence (`a recurring tension among compliance officers…`).
- Never compute p-values or population percentages from a non-random qualitative sample unless justified by a formal content-analysis design.

---

## Part C — Evidence and quote tracing (`analysis/evidence-trace.md`)

Just as quantitative theses trace every number to analysis output, compilative and qualitative theses trace **every verbatim quote, interview excerpt, case fact, legal/policy reference, and secondary statistic** to its exact source before drafting.

### 1. Maintain `analysis/evidence-trace.md`

| Trace ID | Claim / Quote / Fact / Secondary figure | Source / Informant / Document ID | Exact locator (page, section, clause, line/timestamp) | Status (`verified` / `secondary-only` / `needs-check`) | Used in § |
|---|---|---|---|---|---|
| E01 | | | | | |

### 2. Pre-drafting trace checks

Before moving any piece of evidence into a chapter draft:

1. **Verbatim quote integrity:** verify spelling, punctuation, ellipsis `[…]`, and original language against the source PDF or transcript. If translating a quote, note `[own translation]` / `[traduzione propria]` and keep the original in a footnote or appendix when university rules require it.
2. **Secondary statistics:** when citing a number reported by another paper or institutional report (e.g., an OECD or ISTAT figure), trace the exact year, geographic scope, denominator/unit, and primary table—never copy a number quoted secondhand in a blog or news article without checking the primary release.
3. **Primary vs secondary attribution:** never write "Foucault (1975) argues…" if you only read a summary in a 2022 textbook; verify the primary text or cite transparently as a secondary citation.
4. **Anonymization check (qualitative):** verify that no excerpt, job title, organization detail, or date combination inadvertently re-identifies an anonymized informant.

---

## Checkpoint

Before Phase 5 (Outline), present `analysis/synthesis-map.md` (and `analysis/coding-log.md` if qualitative) plus any unresolved `needs-check` items in `analysis/evidence-trace.md` for the student's review.

## Screening log export

For a new review limited to databases and registers, run python3 scripts/review_flow.py decisions.json output-dir --lang en for English or --lang it for Italian (default). Supply source names and reasons in the target language. The SVG labels are localized, while the JSON and CSV keep stable field names and preserve input text. It writes matrix.csv, flow.json and flow.svg. Use a separate output directory. Enter a JSON array with one record per search hit. Every object needs string fields id, source, title and decision. Allowed decisions are duplicate (reason names retained record id), excluded (title/abstract reason), unavailable (retrieval reason), full_excluded (full-text reason), included (requires study, design, finding, limits and locator). Use the same study id only for reports of one study. Track sample overlap separately in the evidence matrix. The diagram counts study IDs and does not establish independence. Example format only:

    [{"id":"r1","source":"Database A","title":"Example report","decision":"included","study":"s1","design":"survey","finding":"record actual finding","limits":"scope","locator":"p. 7"}]

Record actual retrieval and screening decisions, never invent a flow for a narrative review. Validate duplicates, repeated samples and exclusion reasons yourself. The adapted PRISMA 2020 diagram assumes one report per retained record and one study per included report. For multiple studies per report, additional retrieval pathways, automated exclusions or updates use the applicable official template instead. The script checks internal structure, not review quality. See https://www.prisma-statement.org/prisma-2020-flow-diagram (Page et al., 2021, CC BY 4.0).
