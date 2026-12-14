# Voice calibration and drift control

Good prose reads like the author wrote it on their best day—clear, disciplined, and recognizable. This guide explains how to build an evidence-backed **`voice-profile.md`**, apply it during drafting or editing, and audit for **voice drift** across sections or chapters.

---

## 1. Core discipline: observed voice vs requested preferences

Always separate two things that get confused when calibrating style:

1. **Observed voice** — concrete writing habits documented directly in the author's own samples (prior papers, reports, essays, or draft paragraphs).
2. **Requested preferences** — adjustments the author explicitly asks for in the current project (e.g., "keep my direct syntax, but more formal than my blog posts and with fewer parentheticals").

**Two strict rules:**
- **Absence is not a ban.** Seeing zero questions or zero semicolons in a two-paragraph sample does not mean "the author forbids questions." Record it as an observation with sample limits; treat it as a rule only if the author confirms it.
- **Voice never carries sample facts.** Transfer syntactic habits, rhythm, and lexical register from the sample—never anecdotes, examples, opinions, or data from the sample into the new document.

---

## 2. Falsifiability and the generic-paste test

Most style descriptions fail like horoscopes: *"formal yet accessible, clear, rigorous, and engaging."* Every writer wants that, so it constrains nothing and lets the model default to generic AI prose.

Every line in `voice-profile.md` must pass **both** tests:

1. **Cite an exhibit (or explicit intake answer).** Pin every observed habit to at least one verbatim quote (`E1`, `E2`, … — 5 to 60 words) from the author's samples in the Evidence Appendix. Never paraphrase an exhibit, because paraphrasing launders the author's voice back into model-speak. If no writing sample exists yet, mark the profile `Evidence: INTAKE (provisional)` and cite the author's exact answers.
2. **Survive the generic-paste test.** Imagine pasting the line into any other author's profile. Would anyone notice it does not belong?
   - ✗ *Generic (delete):* "Clear and objective, avoids jargon, maintains a professional tone."
   - ✓ *Sharp (keep):* "Opens sections with a concrete tension before naming sources (`E1`, `E4`); alternates 25–35 word explanatory periods with 8–12 word verdict sentences (`E2`); uses impersonal Italian (`si osserva`, `emerge`) with zero first-person pronouns (`E1–E5`), and introduces clarifications with colons rather than parenthetical asides (`E3`)."

A thin sample (under ~500 words) yields a **provisional** profile: state its scope explicitly and refine it once the first section is approved. Mild, neutral prose is a valid voice—describe it concretely ("low ornament, no rhetorical questions, dense evidence-first clauses") rather than inventing personality.

---

## 3. Six voice dimensions to profile

Record only dimensions actually supported by the samples or explicit preferences:

1. **Person and stance:** impersonal (`si rileva`, passive), inclusive first-person plural (`analizziamo`, `we test`), or first-person singular (`io`, `I`)—always bounded by venue, client, or university rules.
2. **Sentence rhythm and variance:** the *mix* of lengths (short claims vs long subordinate periods), not just the average; whether the author builds hypotactic (subordinated) or paratactic periods.
3. **Punctuation of thought:** how the author uses colons (explanation/specification), semicolons (chaining closely linked clauses), parentheses, and incisi.
4. **Source and evidence integration:** whether claims lead with the idea (`La fiducia cala quando… (Rossi, 2022)`) or with the author/source, and which reporting verbs the author naturally uses.
5. **Lexical register and technical glossing:** plain vs formal Italian/English vocabulary, how specialized terms are defined on first use, and explicit **anti-models** (words, constructions, or styles the author dislikes).
6. **House mechanics (fixed once for the whole document):** quote style (`« »`, `“ ”`, or `" "`), apostrophes, `sé stesso` vs `se stesso`, d-eufonica preference, number formatting, citation style, and heading case (sentence case in Italian).

---

## 4. Style-source priority contract

When multiple style signals exist, resolve conflicts in this order:

| Priority | Source | Role |
|---|---|---|
| 1 | **Mandatory guidelines** (university rules, journal house style, client brief) | Binding rules on format, person, citations, and disclosures |
| 2 | **Surrounding approved sections** | Primary continuity anchor for voice, terminology, and mechanics |
| 3 | **Locked `voice-profile.md`** (author samples + preferences) | Guides new drafting, editing, and drift checks |
| 4 | **Reference models** (supervisor theses, benchmark reports, field papers) | Abstract transferable tendencies only (density, claim–evidence adjacency, section conventions)—never copy distinctive phrases or framing |
| 5 | **Neutral genre-appropriate prose** | Fallback when no sample or approved section exists |

### Invariants vs rhetorical latitude (avoiding monotemperature prose)

A voice profile should prevent AI drift without locking the writer into a flat, uniformly cautious "monotemperature" register. Separate **locked invariants** from **rhetorical latitude**:

- **Locked invariants (fixed across the document):** person (`impersonale`, `noi`, or `io`), house mechanics (quotes, decimals, heading case, citation style), consistent key terminology, explicit `AVOID` bans, and full evidence/conservation fidelity.
- **Rhetorical latitude (adapts to section and beat):**
  - *Observed habits are anchors, not quotas.* A habit noted in `E1–En` (e.g., explanatory colons or semicolon contrasts) shows what fits the author's ear—never stamp it onto every paragraph mechanically.
  - *Asymmetric temperature across sections.* Keep procedural/descriptive sections cool and spare; in analytical, interpretive, or executive sections, vary emphasis and sharpness according to the weight of the point.
  - *Declared latitude level in `voice-profile.md`:* `tight` (mirror approved sections closely), `balanced` (default: lock invariants, adapt syntax and analytical temperature to each beat), or `expressive` (sharper critical edge and stronger contrasts within genre norms and verified evidence—never fabricated anecdotes or hype).

---

## 5. Building the profile and the Calibration Test Loop

### When the author supplies 1–3 pages (or 2–3 paragraphs)

1. Read once for overall feel, then once per dimension.
2. Extract 5–12 verbatim exhibits (`E1…En`, 5–60 words each) with their source label (e.g., *Prior report*, *Chapter 1 draft*). Do not invent quantitative averages unless actually counted.
3. Ask at most 2–3 gap-filling questions that the sample cannot answer:
   - What should change from this sample for the current document (e.g., formality, person, sentence length)?
   - Any specific words, constructions, or styles you dislike (anti-model)?
   - Any fixed house-style choices from your template, venue, or supervisor?
4. Draft `voice-profile.md` (template below), including a tailored **AVOID** block pulling the top 10–15 AI/antilingua tells most likely to contaminate this language and genre (from `references/academic-prose-and-anti-slop.md`).

### When no sample exists

Do not run a long questionnaire. Ask three focused questions: (1) target register and preferred person (`impersonal` vs `we`/`noi` vs `I`), (2) an anti-model ("what kind of writing annoys you?"), and (3) one reference text whose clarity you admire. Mark the profile `Evidence: INTAKE (provisional)`.

### Calibration Test Loop (max 2–3 rounds)

Before locking `voice-profile.md`, validate it on prose rather than abstract adjectives:

1. Write **one short calibration paragraph** (80–120 words) on a neutral point from the user's domain using only the profile—no invented data or citations.
2. Ask the user: *"Does this sound like you on your best day? (1) Yes — lock the profile; (2) Close — tell me what feels off (tone, sentence length, person, word choice); (3) Off — share one paragraph you wrote that feels right."*
3. Revise **only** the implicated profile lines and regenerate once. Stop after at most 3 rounds: lock the best version and refine it against the first approved section.

---

## 6. Compact `voice-profile.md` template

```markdown
# Voice profile

Last updated: YYYY-MM-DD · Language: … · Genre/Discipline: … · Evidence: SAMPLES (n texts, ~words) | INTAKE (provisional)

## Scope and limits
- Samples used: [file/label, genre, approximate length]
- Limits: [what the samples do not cover]

## Observed habits (pinned to exhibits)
- **Person & stance:** … (`E1`, `E3`)
- **Rhythm & syntax:** … (`E2`, `E4`)
- **Punctuation & cohesion:** … (`E3`, `E5`)
- **Source integration & vocabulary:** … (`E1`, `E2`)

## Requested preferences (for this project)
- [Explicit adjustments requested by the author, client, or supervisor]

## Rhetorical latitude
- Level: `tight` | `balanced` (default) | `expressive`
- Locked invariants: [person, house mechanics, key terms, AVOID bans]
- Flexible zone: [where emphasis, rhythm, and analytical sharpness can vary]

## House mechanics (locked across sections)
- Quotes: … · Heading case: … · Citation/reference style: … · Oscillating spellings: …

## AVOID (tailored anti-slop & author bans)
- Author/house bans: …
- High-risk AI/antilingua tells for this document: …

## Evidence appendix (verbatim exhibits)
| ID | Verbatim quote (5–60 words) | Sample |
|---|---|---|
| E1 | "…" | … |
```

---

## 7. Voice drift check (between sections or drafts)

Run a drift check whenever a new section feels flat, overly polished, or inconsistent with earlier approved text:

1. Load `voice-profile.md` (and one approved earlier section of the same document, if available) plus `references/academic-prose-and-anti-slop.md`.
2. Inspect the text across the six dimensions. **Every drift finding must quote the drifting passage side-by-side with the exhibit or rule it breaks**—never write "sounds slightly off-voice" without the two quotes next to each other.
3. Flag any cluster of **3+ AI/antilingua tells** in a section, quoted with line locations (use `scripts/prose_audit.py` when files are local).
4. Issue a clear verdict: **aligned**, **drifting**, or **off-voice**.
5. **Distinguish evolution from degradation:** if the author intentionally shifted register across recent approved sections, propose updating `voice-profile.md` after confirmation; if the drift is scattershot or reverts to AI templates, revise the drifting spans to match the profile and earlier sections.
