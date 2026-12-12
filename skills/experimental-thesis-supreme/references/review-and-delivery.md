# Review and delivery

Review in this order. Fix structure before polishing sentences that may be cut. Match the requested intervention depth (`references/academic-prose-and-anti-slop.md`, Section 1):

- **Detect-only / comments only:** report exact spans, observable defects, whether each is a clear problem or a judgment call, and minimal fix directions without rewriting.
- **Line edit (in place):** apply minimal, targeted corrections only to spans with actual defects; leave already clear, student-approved passages untouched (zero churn; honor student vetoes).
- **Substantive revision:** repair structure, argument bridges, or register within scope, surfacing changes to the argument or scope for the student's decision.

## 1. Macro review — structure and argument

- [ ] **The purpose is sharp.** The introduction states the research question and why it matters, theoretically and practically.
- [ ] **Each chapter follows from the previous one**: question → gap → method → findings → meaning. Reading only the first and last paragraph of each chapter still gives a coherent story.
- [ ] **First-sentence skeleton and progression hold.** Read the opening sentences of paragraphs in sequence (`scripts/prose_audit.py <file> --first-sentences`). Flag swappable "mosaic" paragraphs, intermediate treadmill restatements that add no new step, unresolved threads, tangents, and vague collective attributions ("experts believe", "molti studiosi").
- [ ] **The introduction promises what the thesis delivers**, no more and no less.
- [ ] **The literature review synthesizes.** Organized by idea; common strands then departures; ends on the gap. Reject any chain of "Author (year) found… Author (year) found…".
- [ ] **Hypotheses derive from the review**, are stated explicitly, and keep the same wording and numbering in every chapter. At master's and doctoral level, rival hypotheses are stated.
- [ ] **Methods justify, not only describe**, and cover the four validities.
- [ ] **Results are clean.** No outside literature, no interpretation. Flag every sentence containing "this suggests", "surprisingly", "as expected": it belongs in the Discussion.
- [ ] **Hypothesis tests appear in hypothesis order**, each with a verdict against its pre-specified criterion.
- [ ] **The Discussion answers "So what?"** It relates findings to theory and practice and does not restate results. It is not thinner than its importance deserves.
- [ ] **Limitations are explicit and specific**, in their own subsection.
- [ ] **Claims match the evidence.** Justify causal interpretations through the identification strategy, assumptions and threats to validity, including for quasi-experiments. Describe associations when identification is insufficient. Qualify exploratory findings and avoid inferring no effect from non-significance.
- [ ] **The conclusion gives closure**; speculation is labelled.
- [ ] **Length is proportionate**: nothing bloated, nothing too thin.

Common symptoms and fixes:

| Symptom | Fix |
|---|---|
| Discussion reads like a second Results chapter | Cut restatement; add interpretation against theory and practical implications |
| Results interpret | Move interpretation to the Discussion |
| Literature review is an annotated bibliography | Reorganize by idea; end on the gap |
| Vague purpose | Rewrite as a precise question with its significance before anything else |
| Hypotheses changed between chapters | Restore the protocol wording; report any change as a deviation |
| Method described but not justified | Add the reason for each choice, with methodological citations |
| Limitations generic or buried | Make them specific, with the likely direction of bias |

## 2. Methods audit

Run `methods-checklist.md`. Then compare the Methods chapter with `study/protocol.md` and `study/deviations.md` line by line: everything planned is either reported as done or reported as a deviation. Compare the instrument in the appendix with the one actually fielded.

## 3. Number tracing

A number typed by hand stays put when the analysis changes. Check the thesis against the outputs one value at a time. This step reads files; it does not rerun the analysis unless the student agrees.

1. **Freshness.** Confirm the outputs were produced after the last change to scripts and data. If unsure, ask to rerun the pipeline first.
2. **Inventory.** List every quantitative claim in the text, abstract, tables, figure captions, and footnotes: estimates, standard errors, intervals, p-values, sample sizes, percentages, counts, and derived statements ("twice as large", "a 12-point gap"). Include claims that rest on numbers without printing them: a direction, a comparison, "no difference", "the full sample".
3. **Find the producer.** For each value, record the script or statistical procedure, the output and its exact locator, and the corresponding entry in `analysis/output/numbers.md`. Classify it as
   - **traced** — located in a verified statistical output;
   - **derived** — computed from traced values; recompute it and record the formula;
   - **orphan** — no verified output supports it. This is the main finding.
4. **Compare** at the printed precision and class each mismatch by consequence:
   - **substantive** — a different sign, significance verdict, or sample size, a value from a different model or sample, or anything that would change a sentence;
   - **transcription** — transposed digits, a neighbouring cell, a stale value from an earlier run;
   - **rounding** — off by one in the last digit, or truncated instead of rounded.
5. **Check exhibits as a whole**: the same rows, columns, N, and model as the output, and a describing sentence that names the right sample and specification.
6. **Consistency checks that need no code**:
   - the p-value follows from the reported statistic and degrees of freedom;
   - the confidence interval contains its estimate and matches the standard error;
   - percentages correspond to whole numbers of cases at the stated N;
   - condition Ns sum to the total and reconcile with the participant flow;
   - the same quantity has the same value in the abstract, the Results, the Discussion, and the tables.

Report both values for every mismatch (thesis and output) and where each was read; the student decides which is right. Write the trace to `analysis/output/results-trace.md`. Resolve orphaned values against identifiable output or remove them from the manuscript.

## 4. Citation verification

For final sign-off, **return to the original primary passage** (`sources/pdf/` or primary text) rather than relying solely on an earlier agent-written reading note—otherwise an earlier misreading propagates unchecked. Track substantive citations under five explicit states (`source-found`, `text-read`, `claim-supported`, `secondary-only`, `needs-verification`).

For every citation in the text:

1. **It exists.** Authors, year, title, venue, and DOI or URL match a real record found through a search tool or the file in `sources/pdf/`. Never confirm a reference from memory.
2. **The primary passage says what is attributed to it.** Check the specific claim, number, or quote directly against the original source passage and page (if an earlier reading note conflicts with the primary document, correct the note and the draft).
3. **It is in the bibliography**, and every bibliography entry is cited in the text (unless the regulations ask for a list of all sources consulted).
4. **The format is consistent** with the required style, in the text and in the list.
5. **Its status is right**: preprint or published version, edition, no retraction. If a source version or analysis output changes, reset dependent claims to `needs-verification`.

Fix or remove anything that fails. A citation that cannot be verified is deleted along with the claim that depended on it, or the claim is marked `[TO VERIFY]` for the student.

If an automated checker such as the `verify-citations` skill is available, it can speed up step 1. It uploads the document to a third-party service: explain this, and run it only with the student's explicit consent and only on a document that contains no participant data. It does not replace step 2.

## 5. Micro review — line level, anti-slop, and voice drift

Run the layered sweeps and section-scale audit in `references/academic-prose-and-anti-slop.md` (keeping protected content—quotes, citations, formulas, tables, statistical notation—intact):

- [ ] **Claims pre-pass:** run `scripts/prose_audit.py <file> --claims` on local files and resolve any 40+ word paragraph carrying no checkable claim or evidence anchor.
- [ ] **Section-scale naturalness (3+ connected paragraphs):** check lexical recurrence, repeated mini-essay or ordinal scaffolds, monotone sentence/paragraph rhythm, and uniform closers; verify paragraph coherence (abrupt topic shifts or disconnected openings) with minimal repairs first.
- [ ] **Bilingual anti-slop & Italian *puritas*:** clear P0/P1 defects (chat residue, vague attributions, unsupported statistical `significant`/`significativo`, generic openings, antilingua, copula periphrases, *gerundite*, English calques, academic-essay meta-tics, hedge stacks); evaluate P2 candidates (including bipolar negative parallelisms via the Semantic Implication Test, em-dash clusters, parenthetical overload, and bold-colon bullets) in context.
- [ ] **Voice drift check (`references/voice-calibration.md`):** compare against `voice-profile.md` and earlier approved chapters; quote any drifting passage side-by-side with the exhibit/rule it breaks and flag clusters of 3+ AI/antilingua tells. Verify no synthetic "human" quirks were injected.
- [ ] **Consistent terminology and discipline fit:** one name per construct, defined at first use; the same names for conditions and variables in text, tables, and figures; no field-mixing errors or decorative synonym cycling.
- [ ] **Spelling, grammar, and house mechanics:** by tool and by eye, respecting typographic precedence (university template > consistent student convention > default); verify Italian sentence-case headings and high-frequency *puritas* checks (`qual è`, `un po'`, `da/dà`, `né`, paired parenthetical commas, no comma between subject and verb).
- [ ] **Tense:** past for what was done and found, present for established knowledge and what is argued.
- [ ] **Tables, figures, and notation:** numbered, captioned, and cited in the text in order; statistical notation consistent (decimals, p-value format, italics, interval format); abbreviations defined at first use and listed if required.
- [ ] **Headings and placeholders:** headings consistent in style and level; cross-references and page numbers correct; zero leftover placeholders (`[TO VERIFY`, `TODO`, `TBD`, `XX`, `…`).
- [ ] **Preservation gate:** after every substantial rewrite **and** any line edit touching quantitative, cited, or inferential sentences, confirm via `scripts/prose_audit.py --compare <before> <after>` (checks signed numbers/operators, verbatim quotes, citations, display refs, and placeholders) plus manual audit that informative negations, attribution attachment, modality, causal strength, population, and scope survived intact, and that no apparatus link or demonstrative antecedent was stranded by a deletion.

## 6. Mock defense

Prepare the questions a committee would ask, and have the student answer aloud or in writing before seeing suggested answers.

- Why this question? What is the contribution in one sentence?
- Why this design and not [the obvious alternative]?
- How was the sample size decided? What could the study not detect?
- What exactly differed between conditions? Could anything else explain the result?
- Why this measure? How do you know it measures the construct?
- Walk through the main test: what it compares and what the numbers mean.
- What does the non-significant result tell us, and what does it not?
- Which analyses were planned and which were not?
- To whom do the results generalize?
- What is the most serious limitation? What would you do differently?
- What should the next study be?

Any question the student cannot answer points to a part of the thesis to simplify, explain, or rewrite.

## 7. Delivery

**Abstract.** Written last, from the finished text: objective, method, main result with its key number, conclusion. Within the word limit; in each required language; keywords added. Trace its numbers like any others.

**Bibliography.** Generated from the citations actually used, in the required style, preferably from a reference manager rather than by hand. Check a sample of entries against the sources: reference managers import wrong metadata.

**Appendices.** Full instrument in presentation order; stimuli and materials; consent form; ethics approval if obtained; pre-registration or dated protocol and the plan-to-thesis map; supplementary tables (robustness, full models); analysis code or a link to it.

**Front matter and declarations.** Title page in the official format; declaration of originality; the AI-use disclosure the university requires, describing truthfully which tools were used and for what; acknowledgements; table of contents; lists of tables and figures.

**Assembly.** Use the university template. In Word: real heading styles, automatic table of contents, captions and cross-references as fields, page numbering by section as required. In LaTeX: compiles without errors, no undefined references or citations. Export to PDF (PDF/A if required) and check the PDF itself: fonts, figures, page breaks, margins, page count, file size, file name convention.

**Final pass.** Read the PDF from start to finish once, as a committee member would. Check the editable manuscript and final export for leaked evidence notes, internal paths, review prompts, or unresolved placeholders. Preserve the formal citations and bibliography.

**Process reminders.**

- The student self-edits before the supervisor sees a draft: supervisors do not copy-edit.
- Leave time for the supervisor to read the full draft at least twice, and for the committee to receive it in advance.
- Many universities run a plagiarism check: know the procedure and the deadline.
- Expect revisions after the defense and budget time for them.

## Final checklist

- [ ] Macro review findings resolved
- [ ] Methods checklist complete; protocol and thesis agree; deviations reported
- [ ] Every number traced; no orphans; no substantive mismatches
- [ ] Every citation verified for existence and for content; text and bibliography match
- [ ] No placeholders left
- [ ] Abstract, declarations, and appendices complete
- [ ] Format matches the regulations; PDF checked
- [ ] The student can answer the mock defense questions
- [ ] `progress.md` updated with the final state
