# Drafting

## 1. The cycle for every subsection

**Step A — Read.** Open the source hierarchy, read the primary sources for this subsection in full and the supporting ones within scope, and update the reading notes. Do this even if the source was read in an earlier session.

**Step A.5 — Student raw-material brief (optional, high leverage).** Before drafting a Literature Review, Methods, or Discussion subsection, ask the student (if not already supplied) for 3–5 rough bullets in their own words: an observation from the data, a tension between two papers, a practical decision made during collection, or a doubt about a limitation. Grounding the subsection in the student's actual reading and decisions produces authentic scholarly voice without violating *Nothing invented*. If no rough bullets are supplied, proceed cleanly from verified reading notes, protocol, and outputs—never fabricate perspective or anecdotes to fill the gap.

**Step B — Write, in two stages.**

1. *Skeleton.* List the subsection's claims in order as short bullets, each with the evidence that supports it (source and page, or output file and table). If a claim has no evidence, cut it or mark it `[TO VERIFY: …]`.
2. *Prose.* Turn the skeleton into connected paragraphs. Keep normal academic citations in the prose. Deliver the evidence notes alongside it for the student's review.

### Student-only evidence notes

Label the two outputs **Thesis text** and **Evidence notes for review**, using the student's language. In chat, use two separate blocks. When editing manuscript files, keep only the thesis text in those files and give the notes separately, in chat or in the project's existing review notes.

For each substantive claim in the current draft or revision, identify the sentence by quoting its shortest distinctive wording in the notes. Record the source or output and its exact locator, then explain briefly what supports the wording and where the evidence stops. One row can cover several claims only if it maps each of them explicitly. Transitions and statements of the thesis's own aims need no evidence row.

| Sentence or assertion | Source and locator | Support, limit, or action needed |
|---|---|---|
| Quote the relevant wording from the draft | Literature: source and printed page, section, table, or figure. Study output: file or extract, table and row, with the column when needed. | Identify the passage or data used and why it supports the claim. For a result, verify outcome, unit, contrast direction, and model or analysis population where applicable. Cite the calculation if derived. |

Use the existing reading notes and number log as inputs. When some evidence is missing, write only the supported sentences in the thesis block and put the omission and next check in the notes. Reserve `[TO VERIFY: …]` markers inside prose for an explicitly requested fill-in draft. Keep the searchable tag and write its description in the student's language. Refresh affected evidence rows when the wording or source changes. Keep review headings, rationale, internal identifiers and paths, and verification questions out of the manuscript and all final exports.

Demonstrations using a supplied fictional source or synthetic data must be labeled outside the sample paragraph and in the notes. Keep the demonstration and its citations out of the real manuscript and bibliography.

Draft in subsections of roughly 500–1000 words and group related blocks for the student's review. Update `progress.md` with what is drafted, what remains provisional, and which questions require the student's decision.

## 2. Paragraph craft

- **One paragraph, one point—never one identical mold.** Open with the sentence that carries the paragraph's job, but vary paragraph architecture across adjacent paragraphs (data-first, tension/exception-first, grouped synthesis, or a short 2-sentence pivot) instead of repeating `generic opener → development → didactic wrap-up` on every block. Read the opening sentences of consecutive paragraphs in sequence (`scripts/prose_audit.py <file> --first-sentences`): they must trace a real progression of the argument, not restated headings or an unlinked mosaic.
- **Claim → evidence → implication (without summary echoes).** Say it, support it, and state what it means only when the implication is not already obvious; drop closing summary sentences (`Nel complesso…`, `Taken together…`) that merely restate the opening line. Before polishing a paragraph, confirm it makes a checkable claim tied to verified evidence (`scripts/prose_audit.py <file> --claims`).
- **Link paragraphs by content, not by connective glue.** Cut mechanical sentence-initial transitions (`Inoltre`, `In questo contesto`, `Di conseguenza`, `Moreover`, `Furthermore`) whenever repeating the construct or picking up the prior sentence's mechanism carries the link naturally. Anchor each sentence on known information before adding new information (topic → comment) so the end of one paragraph makes the next one necessary.
- **Tie sentence rhythm to function.** Avoid metronome runs of 4+ consecutive sentences of nearly identical length. Use short, direct sentences for key findings, verdicts, or pivots, and longer periods only when qualifying a method, boundary condition, or comparison between studies.
- **Define a term once and keep it.** A construct called "trust" in Chapter 2 is not "confidence" in Chapter 4. Synonyms read as different variables. Follow discipline conventions and avoid field-mixing errors (see `references/academic-prose-and-anti-slop.md`, Section 5).
- **Prefer plain, precise sentences.** Active voice where the actor matters; functional passive when procedure or object is the focus; one idea per sentence; weave comparative values and caveats into main clauses rather than overloading parentheses or dumping raw inline symbols in narrative prose.
- **Write in the student's voice**, calibrated via `voice-profile.md` (`references/voice-calibration.md`) and surrounding approved chapters. Leave passages the student already wrote clearly untouched, and never inject synthetic quirks or invented first-person reactions.

### Prose revision pass

For the full editing contract, bilingual Italian/English anti-slop catalog, section-scale pattern audit, and discipline norms, read `references/academic-prose-and-anti-slop.md`. Before handing over a block, revise top-down (content first, words last):

1. **Check claims and paragraph roles first.** Confirm every substantive paragraph carries a verifiable claim and advances the subsection's question. On 3+ connected paragraphs, inspect the block as a system: eliminate repeated four-move mini-essay molds, serial `First… Second… Third…` scaffolds, and identical paragraph closers.
2. **Cut empty setup, antilingua, and repetition.** Remove stock openings, announcements of what the paragraph will say, copula periphrases (`si configura come`, `serves as`), bureaucrat-speak, trailing gerund chains (*gerundite*), hollow intensifiers, and closing echoes. In Italian, openings such as «Nel contesto odierno, sempre più complesso» and «È importante sottolineare che» usually add nothing. Start with the study's question, claim, method, or result.
3. **Replace vague emphasis with a verified specific—never an invented one.** Ask whether the sentence could be pasted into an unrelated thesis. If so, name the actual construct, sample, contrast, method, or limitation supported by verified notes or outputs. If the specific is missing, cut the filler or mark the gap in the evidence notes. Never rotate synonyms for a technical term.
4. **Make transitions and contrasts earn their place.** State the actual relationship between ideas: a shared finding, a disagreement, a methodological difference, or an implication. Cut decorative negative parallelisms (`non è X, ma Y` / `not just X, it's Y`) **only** when affirming `Y` already logically entails `not X` in context; preserve informative exclusions, theoretical contrasts, and direct quotes.
5. **Run the meaning-conservation gate.** Compare the revised block against the pre-edit text and the evidence notes across five axes: (a) numbers, units, and statistics; (b) informative negations and contrast direction; (c) modality and causal force; (d) population, scope, and conditions; (e) verbatim quotes, citations, and Figure/Table/Appendix references. A shorter sentence must never imply a stronger result. On local files, run `scripts/prose_audit.py` (and `--compare` after substantial rewrites) and refresh affected evidence rows if a claim changes.

For example, revise «È importante sottolineare che i risultati evidenziano interessanti differenze tra i due gruppi» to «Nel campione analizzato, il punteggio medio di fiducia nella marca era più alto nel gruppo B» only if the verified output supports that outcome and direction. Include the estimate and uncertainty where needed for the Results section.

## 3. Citations in the text

- Insert the citation while writing the sentence, in the chosen style, never "later".
- Each citation supports a specific claim. Do not stack six references behind a vague sentence.
- Distinguish what a source **found** from what its authors **argue** and from what **you** infer.
- Paraphrase by default; quote only when the exact wording matters, with a page number.
- Cite the source that was read. For a finding known only through another paper, use a secondary citation or obtain the original.
- Report prior findings in the past tense ("X found"); established knowledge and your own argument in the present.

## 4. Chapter by chapter

### Methods (write first)

Write from `study/protocol.md` and `study/deviations.md`. The standard is **replicability**: a competent reader could repeat the study from this chapter and its appendices.

- **Justify, do not only describe.** For every choice (design, sample, scale, test) say why this one and not the obvious alternative, with a methodological reference where one exists.
- Past tense for what was done.
- Report what actually happened, including what went differently from the plan.
- State the sample size justification with every input (see `sample-and-power.md`).
- State plainly whether the study was pre-registered, registered with the supervisor only, or planned after collection.
- Put full materials in appendices and point to them.
- Run `methods-checklist.md` against the draft.

### Results (write second)

Write from verified `analysis/output/` entries only. Apply the pre-drafting trace check in `analysis-and-results.md` (section 10) before transferring a result into prose.

- **No interpretation, no outside literature.** Report what was found, not why or whether it is good news.
- Follow the order: participant flow, sample description, preliminary checks, confirmatory tests in hypothesis order, robustness, exploratory.
- For each hypothesis: restate it, name the test, give the estimate with its interval and the test statistic, and say whether the pre-specified criterion for support was met.
- Null and contrary results get the same space and the same precision as supportive ones.
- Text points to tables and figures and states the takeaway; it does not repeat every cell.

### Theoretical framework and literature review

- **Synthesize by idea, not by author.** A paragraph that begins with an author's name and summarizes one paper is a warning sign. Begin with the idea; bring authors in as evidence.
- For each idea: where studies converge, where they diverge, and why (different methods, samples, definitions).
- Evaluate, do not only report: note the strength of designs and the size of effects.
- Build towards the gap. The reader should reach the hypotheses feeling they were inevitable.
- Close the chapter with the hypotheses, each derived from what precedes it and each with its rival explanation.

### Discussion

The chapter that answers **"So what?"**

1. Open with the answer to the research question in plain language, without statistics.
2. Take each main finding: what it means, how it agrees or disagrees with the literature in Chapter 2, and the most plausible explanations, including the rival ones.
3. Unexpected and null results: discuss them honestly. Use the sensitivity analysis and the confidence interval to say which effect sizes the study could and could not rule out.
4. Theoretical implications, then practical ones.
5. **Limitations**, specific to this study and with their likely direction of bias: sample and generalizability, measures, manipulation strength, design, deviations from the plan. No generic disclaimers.
6. Future research that follows from the limitations and the findings.

Do not restate results number by number, and do not introduce results that are not in the Results chapter.

### Conclusions

Short. The question, the answer, the contribution, what follows. No new evidence, no new citations beyond those needed to tie back to the literature. Speculation is allowed if labelled.

### Introduction (write near the end)

A funnel: the broad problem and why it matters → what is known → what is missing → this thesis's question and approach → contribution → map of the chapters. Write it once the thesis exists, so it promises exactly what is delivered.

### Abstract (write last)

Objective, method (design, sample, measures), main result with its key number, conclusion. No citations, no undefined abbreviations, nothing that is not in the thesis. Respect the word limit.

## 5. Calibrated language

Match the verb to the evidence.

| Evidence | Language |
|---|---|
| Randomized experiment, confirmatory test, criterion met | "increased", "reduced", "caused" within the sample and conditions studied |
| Quasi-experiment or correlational data | "was associated with", "predicted", "was higher among" |
| Exploratory analysis | "suggests", "is consistent with", "may"; framed as a hypothesis for future work |
| Non-significant result | "the study did not detect"; "effects larger than … can be ruled out" only if an equivalence test or the interval supports it |

- "Not significant" never becomes "no effect" or "no difference".
- "Significant" means statistically significant: always pair it with the size of the effect and whether that size matters.
- "Marginally significant" and "a trend towards" are not results. The criterion was fixed in advance.
- "Proves" has no place in an empirical thesis.
- Hedge once, where the uncertainty is. A sentence with three hedges says nothing.

## 6. Continuity across sessions

- After each subsection, update `progress.md`: what was written, word count, decisions taken, open questions, the next step.
- When a chapter closes, append a summary of at most 200 words to the chapter summary log: arguments made, terms defined, numbers that later chapters will reuse, the link to the next chapter.
- Before starting a chapter, re-read all summaries, the approved outline, and the hypotheses.
- Keep a single list of `[TO VERIFY]` placeholders and clear it before Phase 7 ends.
