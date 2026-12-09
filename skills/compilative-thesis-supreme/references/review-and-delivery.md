# Review and delivery (compilative, qualitative, theoretical & analytical reports)

Review in this order. Fix structure and evidence before polishing sentences that may be cut. Match the requested intervention depth (`references/academic-prose-and-anti-slop.md`, Section 1):

- **Detect-only / comments only:** report exact spans, observable defects, whether each is a clear problem or a judgment call, and minimal fix directions without rewriting.
- **Line edit (in place):** apply minimal, targeted corrections only to spans with actual defects; leave already clear, student-approved passages untouched (zero churn; honor author vetoes).
- **Substantive revision:** repair structure, argument bridges, or register within scope, surfacing changes to argument or scope for the student's decision.

---

## 1. Macro review — structure, synthesis, and argument

- [ ] **The question and purpose are sharp.** The introduction states a real researchable question, clear scope boundaries, and why it matters.
- [ ] **Each chapter earns the next:** question & scope → conceptual/methodological foundation → structured synthesis or case analysis → critical discussion → conclusion.
- [ ] **First-sentence skeleton holds.** Read paragraph openings in sequence (`scripts/prose_audit.py <file> --first-sentences`). Flag swappable "mosaic" paragraphs, intermediate treadmill restatements, unresolved threads, tangents, and vague collective attributions (`experts argue`, `molti studiosi`).
- [ ] **Synthesis, not annotated bibliography.** Core chapters are organized by ideas, debates, analytical axes, or themes—reject any chain of "Author A (year) says… Author B (year) says…".
- [ ] **Rival views and counter-evidence are engaged fairly.** The thesis steelmans competing schools or negative cases instead of cherry-picking confirming sources.
- [ ] **The Introduction promises what the thesis delivers**, no more and no less.
- [ ] **Discussion answers "So what?"** Connects synthesis/findings back to theory and practice without merely repeating earlier chapters.
- [ ] **Limitations are specific and honest** (corpus boundaries, language/access limits, secondary-source caveats, qualitative transferability/reflexivity), in their own subsection.
- [ ] **Claims match what the evidence licenses.** No universal causal claims from qualitative cases or descriptive reviews; no unsupported statistical `significant`/`significativo`.
- [ ] **Length is proportionate:** load-bearing debates and core analyses get the space they deserve; background stays lean.

Common symptoms and fixes:

| Symptom | Fix |
|---|---|
| Core chapters read like book reports | Reorganize by analytical axes from `analysis/synthesis-map.md`; foreground tensions and comparisons |
| One-sided argument | Add rival perspectives or negative cases and specify boundary conditions |
| Qualitative findings overgeneralize | Scope claims explicitly to the examined cases/informants; replace vague quantifiers with concrete counts or pattern descriptions |
| Discussion repeats earlier chapters | Cut restatement; add synthesis across axes, theoretical/practical implications, and specific limitations |
| Vague or drifting central question | Tighten the question and align Introduction, synthesis axes, and Conclusions |

---

## 2. Framework & methodology audit

Compare the Methodology / Corpus section against `study/framework.md`:

- [ ] Search databases, query strings, timeframe, and inclusion/exclusion criteria are reported transparently (compilative/review tracks).
- [ ] Case/informant selection rationale, protocol, coding strategy, triangulation, negative-case check, and reflexivity are reported honestly (qualitative/case-study tracks).
- [ ] Any deviations from the initial framework or codebook are logged and explained.
- [ ] Ethics approvals, informed consent, and anonymization procedures are reported truthfully (never invent approvals; verify no excerpt inadvertently re-identifies an anonymized informant).

---

## 3. Evidence, quote, and secondary-figure tracing

Check the manuscript against `analysis/evidence-trace.md` and `sources/notes/`:

1. **Verbatim quotes & excerpts:** exact wording, punctuation, ellipsis `[…]`, page/transcript locator, and translation note (`[traduzione propria]` / `[own translation]`) if translated.
2. **Primary vs secondary citations:** confirm every primary attribution was actually read in the primary text; otherwise cite transparently as a secondary citation.
3. **Case facts, legal/policy citations, and dates:** verify exact statute numbers, publication/enactment dates, and organizational facts against primary documents.
4. **Secondary statistics:** verify every figure cited from an external paper or institutional report (exact value, unit/denominator, year, geographic scope, and source table).
5. **Consistency across chapters:** the same date, count, case attribute, or secondary figure matches across Abstract, core chapters, Discussion, and tables.

Classify any unverified item as **orphan** and either trace it to a primary locator or remove/flag it before delivery.

---

## 4. Citation verification

For every citation in the text:

1. **It exists:** authors, year, title, venue, and DOI/URL match a real record in `sources/pdf/` or a verified bibliographic search. Never verify from memory.
2. **It supports the exact claim attributed to it:** re-open the reading note or source PDF and check the specific claim or page.
3. **1-to-1 match with bibliography:** every in-text citation appears in the bibliography, and every bibliography entry is cited in the text (unless department rules ask for a wider list of consulted works).
4. **Consistent citation style** in text, footnotes, and bibliography.
5. **Status & edition accuracy:** published vs preprint, correct edition/translation, no retraction or superseded statute without note.

---

## 5. Micro review — anti-slop, Italian *puritas*, and voice drift

Run the layered sweeps and section-scale audit in `references/academic-prose-and-anti-slop.md` (keeping protected regions—quotes, citations, formulas, tables—intact):

- [ ] **Claims pre-pass:** run `scripts/prose_audit.py <file> --claims` on local files and resolve genuinely unsupported 40+ word paragraphs.
- [ ] **Section-scale naturalness (3+ connected paragraphs):** break repeated mini-essay molds, serial ordinal scaffolds, monotone sentence/paragraph rhythm, and didactic wrap-up closers.
- [ ] **Bilingual anti-slop & Italian *puritas*:** clear P0/P1 defects (chat residue, vague attributions, generic openings, antilingua, copula periphrases, *gerundite*, English calques, academic-essay meta-tics, hedge stacks); judge P2 candidates (including negative parallelisms via the Semantic Implication Test, em-dash clusters, parenthetical overload) in context.
- [ ] **Voice drift check (`references/voice-calibration.md`):** compare against `voice-profile.md` and approved earlier chapters; quote any drifting passage side-by-side with the exhibit/rule it breaks and flag 3+ tell clusters. Confirm no synthetic "human" quirks were added.
- [ ] **Consistent terminology:** one term per construct across every chapter; zero decorative synonym cycling.
- [ ] **Spelling, grammar, and house mechanics:** respect typographic precedence (university template > consistent student convention > default); verify Italian sentence-case headings and *puritas* checks.
- [ ] **Zero leftover placeholders:** no `[TO VERIFY`, `TODO`, `TBD`, `XX`, or leaked review notes/internal paths.
- [ ] **Preservation gate:** after every substantial rewrite or line edit touching cited/inferential sentences, run `scripts/prose_audit.py --compare <before> <after>` and verify quotes, citations, secondary numbers, informative negations, modality, and scope survived intact.

---

## 6. Mock defense

Have the student answer aloud or in writing before seeing suggested answers:

- What is your central research question and your main thesis claim in two sentences?
- Why did you draw your corpus / time / case boundaries where you did—and what would change if you included [an obvious omitted case or school]?
- How did you avoid cherry-picking sources that confirm your view?
- Which author or school poses the strongest objection to your argument, and how do you answer it?
- (Qualitative) Why these specific cases/informants, how did you code the material, and what disconfirming evidence did you encounter?
- What is the weakest link in the existing literature you reviewed—and what is the main limitation of your own thesis?
- If a practitioner, policymaker, or future researcher reads only your conclusions, what concrete insight or next step should they take away?

Any question the student cannot answer points to a section to clarify or strengthen.

---

## 7. Delivery

- **Abstract:** written last from the finished manuscript (question, corpus/method, core synthesis/findings, conclusion), within word limits and in each required language.
- **Bibliography:** generated from citations actually used, spot-checked against primary metadata.
- **Appendices:** search log / screening summary, literature matrix excerpt, interview guide, codebook, or document index as relevant.
- **Front matter & declarations:** official title page, originality declaration, truthful AI-use disclosure if required by the university, table of contents, lists of tables/figures/abbreviations.
- **Assembly & final PDF pass:** real heading styles, automatic TOC, verified cross-references, clean page breaks/margins, zero leaked evidence notes or placeholders.

## Final checklist

- [ ] Macro review findings resolved; zero author-by-author summary chains
- [ ] Framework / methodology audit complete
- [ ] Every quote, case fact, and secondary number traced; zero orphans
- [ ] Every citation verified for existence and content; 1-to-1 match with bibliography
- [ ] Anti-slop, voice drift, and `--compare` preservation gate passed
- [ ] No placeholders or internal notes left
- [ ] Abstract, declarations, bibliography, and appendices complete
- [ ] PDF inspected; mock defense practiced; `progress.md` updated
