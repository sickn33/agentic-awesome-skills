# Voice calibration and drift control

A thesis must read like the student wrote it on their best day—clear, disciplined, and recognizable when defended aloud before the committee. This guide explains how to extract an evidence-backed **student voice profile** in Phase 0, apply it during Phase 6 drafting, and audit for **voice drift** in Phase 7.

---

## 1. Core discipline: observed voice vs requested preferences

Always separate two things that get confused when calibrating style:

1. **Observed voice** — concrete writing habits documented directly in the student's own samples (prior essays, lab reports, earlier chapters, or draft paragraphs).
2. **Requested preferences** — adjustments the student explicitly asks for in the thesis (e.g., "keep my direct syntax, but more formal than my exam essays and with fewer parentheticals").

**Two strict rules:**
- **Absence is not a ban.** Seeing zero questions or zero semicolons in a two-paragraph sample does not mean "the student forbids questions." Record it as an observation with sample limits; treat it as a rule only if the student confirms it.
- **Voice never carries sample facts.** Transfer syntactic habits, rhythm, and lexical register from the sample—never anecdotes, examples, opinions, or data from the sample into the thesis.

---

## 2. Falsifiability and the generic-student-paste test

Most style descriptions fail like horoscopes: *"formal yet accessible, clear, rigorous, and engaging."* Every thesis student wants that, so it constrains nothing and lets the model default to generic AI prose.

Every line in `voice-profile.md` must pass **both** tests:

1. **Cite an exhibit (or explicit intake answer).** Pin every observed habit to at least one verbatim quote (`E1`, `E2`, … — 5 to 60 words) from the student's samples in the Evidence Appendix. Never paraphrase an exhibit, because paraphrasing launders the student's voice back into model-speak. If no writing sample exists yet, mark the profile `Evidence: INTAKE (provisional)` and cite the student's exact answers.
2. **Survive the generic-student-paste test.** Imagine pasting the line into any other student's thesis profile. Would anyone notice it does not belong?
   - ✗ *Generic (delete):* "Clear and objective, avoids jargon, maintains an academic tone."
   - ✓ *Sharp (keep):* "Opens literature paragraphs with a concrete tension before naming authors (`E1`, `E4`); alternates 25–35 word explanatory periods with 8–12 word summary sentences (`E2`); uses impersonal Italian (`si osserva`, `emerge`) with zero first-person pronouns (`E1–E5`), and introduces empirical gaps with colons rather than parenthetical asides (`E3`)."

A thin sample (under ~500 words) yields a **provisional** profile: state its scope explicitly and refine it once the first Methods or Literature Review subsection is approved. Mild, neutral academic writing is a valid voice—describe it concretely ("low ornament, no rhetorical questions, dense citation-first clauses") rather than inventing personality.

---

## 3. Six academic voice dimensions to profile

Record only dimensions actually supported by the samples or explicit preferences:

1. **Person and stance:** impersonal (`si rileva`, passive), inclusive first-person plural (`analizziamo`, `we test`), or first-person singular (`io`, `I`)—always bounded by university and supervisor rules.
2. **Sentence rhythm and variance:** the *mix* of lengths (short claims vs long subordinate periods), not just the average; whether the student builds hypotactic (subordinated) or paratactic periods.
3. **Punctuation of thought:** how the student uses colons (explanation/specification), semicolons (chaining closely linked clauses), parentheses, and incisi.
4. **Source integration and reporting:** whether claims lead with the idea (`La fiducia cala quando… (Rossi, 2022)`) or with the author, and which reporting verbs the student naturally uses.
5. **Lexical register and technical glossing:** plain vs formal Italian/English vocabulary, how specialized terms are defined on first use, and explicit **anti-models** (words, constructions, or styles the student dislikes).
6. **House mechanics (fixed once for the whole thesis):** quote style (`« »`, `“ ”`, or `" "`), apostrophes, `sé stesso` vs `se stesso`, d-eufonica preference, number formatting, citation style, and heading case (sentence case in Italian).

---

## 4. Style-source priority contract

When multiple style signals exist, resolve conflicts in this order:

| Priority | Source | Role |
|---|---|---|
| 1 | **University regulations & supervisor instructions** | Binding rules on format, person, citation style, and disclosures |
| 2 | **Surrounding approved thesis chapters** | Primary continuity anchor for voice, terminology, and mechanics |
| 3 | **Locked `voice-profile.md`** (student samples + preferences) | Guides new drafting and drift checks |
| 4 | **Supervisor's reference theses / discipline papers** | Abstract transferable tendencies only (density, claim–evidence adjacency, section conventions)—never copy distinctive phrases, templates, or framing |
| 5 | **Neutral field-appropriate academic prose** | Fallback when no sample or approved chapter exists |

**Older drafts:** use an older draft for terminology and study continuity; adopt its expression style only if the student explicitly asks. When switching between chapters, respect genre differences: **Methods** is procedural and spare, **Results** is strictly descriptive, and **Discussion** is interpretive—keep one authorial voice while adapting to each chapter's rhetorical job.

### Invariants vs rhetorical latitude (avoiding monotemperature prose)

A voice profile should prevent AI drift without locking the writer into a flat, uniformly cautious "monotemperature" register. Separate **locked invariants** from **rhetorical latitude**:

- **Locked invariants (fixed across the thesis):** person (`impersonale`, `noi`, or `io`), house mechanics (quotes, decimals, heading case, citation style), consistent construct terminology, explicit `AVOID` bans, and full evidence/conservation fidelity.
- **Rhetorical latitude (adapts to chapter and beat):**
  - *Observed habits are anchors, not quotas.* A habit noted in `E1–En` (e.g., explanatory colons or semicolon contrasts) shows what fits the student's ear—never stamp it onto every paragraph mechanically, and never treat a thin sample as a straitjacket.
  - *Asymmetric temperature in Literature Review and Discussion.* Keep **Methods** and **Results** cool and spare; in **Literature Review** and **Discussion**, vary emphasis and analytical sharpness according to the weight of the point. Spend space and sharper critical phrasing on the 1–2 load-bearing tensions, methodological flaws, or rival explanations; compress secondary caveats into crisp, brisk sentences.
  - *Declared latitude level in `voice-profile.md`:* `tight` (mirror approved chapters closely), `balanced` (default: lock invariants, adapt syntax and analytical temperature to each beat), or `expressive-analytic` (sharper critical edge and stronger evaluative contrasts in Literature Review and Discussion, strictly within discipline norms and verified evidence—never fabricated anecdotes or hype).

---

## 5. Building the profile and the Calibration Test Loop

### When the student supplies 1–3 pages (or 2–3 paragraphs)

1. Read once for overall feel, then once per dimension.
2. Extract 5–12 verbatim exhibits (`E1…En`, 5–60 words each) with their source label (e.g., *Bachelor's essay*, *Lab report 2025*). Do not invent quantitative averages unless actually counted.
3. Ask at most 2–3 gap-filling questions that the sample cannot answer:
   - What should change from this sample for the thesis (e.g., formality, person, length of periods)?
   - Any specific words, constructions, or styles you dislike (anti-model)?
   - Any fixed house-style choices from your supervisor or template?
4. Draft `thesis/voice-profile.md` (template below), including a tailored **AVOID** block pulling the top 10–15 AI/antilingua tells most likely to contaminate this thesis's language and discipline (from `references/academic-prose-and-anti-slop.md`).

### When no sample exists

Do not run a long questionnaire. Ask three focused questions: (1) preferred person (`impersonal` vs `we`/`noi`), (2) an anti-model ("what kind of academic writing annoys you?"), and (3) a supervisor thesis or discipline paper whose clarity you admire. Mark the profile `Evidence: INTAKE (provisional)`.

### Calibration Test Loop (max 2–3 rounds)

Before locking `voice-profile.md`, validate it on prose rather than abstract adjectives:

1. Write **one short calibration paragraph** (80–120 words) on a neutral methodological or background point using only the profile—no invented data or citations.
2. Ask the student: *"Does this sound like you on your best day? (1) Yes — lock the profile; (2) Close — tell me what feels off (tone, sentence length, person, word choice); (3) Off — share one paragraph you wrote that feels right."*
3. Revise **only** the implicated profile lines and regenerate once. Stop after at most 3 rounds: lock the best version and refine it against the first approved thesis subsection. In non-interactive or trial runs where the student has not yet reacted, save the profile as `Evidence: SAMPLES (provisional — pending student validation)` and keep the calibration paragraph ready for confirmation.

---

## 6. Compact `voice-profile.md` template

Save to `thesis/voice-profile.md` (optional project file) and record its status in `progress.md`.

```markdown
# Student voice profile

Last updated: YYYY-MM-DD · Language: … · Discipline: … · Evidence: SAMPLES (n texts, ~words) | INTAKE (provisional)

## Scope and limits
- Samples used: [file/label, genre, approximate length]
- Limits: [what the samples do not cover]

## Observed habits (pinned to exhibits)
- **Person & stance:** … (`E1`, `E3`)
- **Rhythm & syntax:** … (`E2`, `E4`)
- **Punctuation & cohesion:** … (`E3`, `E5`)
- **Source integration & vocabulary:** … (`E1`, `E2`)

## Requested preferences (for this thesis)
- [Explicit adjustments requested by the student or supervisor]

## Rhetorical latitude
- Level: `tight` | `balanced` (default) | `expressive-analytic`
- Locked invariants: [person, house mechanics, construct terms, AVOID bans]
- Flexible zone: [e.g., sharper critical contrast on load-bearing tensions in Lit Review/Discussion; natural mix of sentence lengths and punctuation without mechanical quotas]

## House mechanics (locked across chapters)
- Quotes: … · Heading case: … · Citation style: … · Oscillating spellings: …

## AVOID (tailored anti-slop & student bans)
- Student/supervisor bans: …
- High-risk AI/antilingua tells for this thesis: …

## Evidence appendix (verbatim exhibits)
| ID | Verbatim quote (5–60 words) | Sample |
|---|---|---|
| E1 | "…" | … |
```

---

## 7. Voice drift check (Phase 7 or between chapters)

Run a drift check whenever a new chapter feels flat, overly polished, or inconsistent with earlier chapters:

1. Load `thesis/voice-profile.md` (and one approved earlier chapter of the same thesis, if available) plus `references/academic-prose-and-anti-slop.md`.
2. Inspect the chapter across the six dimensions. **Every drift finding must quote the drifting passage side-by-side with the exhibit or rule it breaks**—never write "sounds slightly off-voice" without the two quotes next to each other.
3. Flag any cluster of **3+ AI/antilingua tells** in a subsection, quoted with line locations (use `scripts/prose_audit.py` when files are local).
4. Issue a clear verdict: **aligned**, **drifting**, or **off-voice**.
5. **Distinguish evolution from degradation:** if the student intentionally shifted register across recent approved sections, propose updating `voice-profile.md` after confirmation; if the drift is scattershot or reverts to AI templates, revise the drifting spans to match the profile and earlier chapters.
