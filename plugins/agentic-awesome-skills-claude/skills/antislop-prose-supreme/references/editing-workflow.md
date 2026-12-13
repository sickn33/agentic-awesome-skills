# Extended editing passes

## Register & audience presets (when no sample exists)

If the user wants to set a tone of voice without supplying writing samples, ask at most three quick questions—(1) target register below, (2) preferred person (`impersonal` / `we` / `I`), and (3) any words or styles they hate (anti-model)—then save a provisional `voice-profile.md`:

| Register | Typical documents | Person & cadence | Key editorial priorities |
|---|---|---|---|
| **Academic / Research** | Theses, journal papers, literature reviews | Impersonal or `we`/`noi` per discipline; varied periods | Claim–evidence fidelity, discipline terminology, calibrated hedging, zero hype |
| **Executive / Business Report** | Strategy memos, market reports, board decks | Direct, active, decision-oriented; crisp openings | Answer-first structure, quantified claims, cut consulting fluff (`leverage`, `synergy`, `unlock`) |
| **Technical / Engineering** | Specs, RFCs, postmortems, docs | Direct, concrete, actor-clear; functional passive allowed | Exact terms and units, zero filler framing, no synonym cycling |
| **Essay / Longform** | Cultural essays, policy briefs, op-eds | Controlled `I`/`we` or impersonal; rhythmic contrast | Authentic argument arc, zero rhetorical clichés or forced contrarianism |
| **Editorial / Newsletter** | Articles, founder updates, public notes | Conversational-sharp without forced quirks | Concrete specifics over slogans, no fake candor or staccato gimmickry |

---

## The workflow

### Step 1 — Calibrate voice (optional or first run)

Read `references/voice-calibration.md`.

- **With samples (1–3 pages or 2–3 paragraphs):** extract 5–12 verbatim exhibits (`E1…En`), separate **observed habits** from **requested adjustments**, run the generic-paste test so no horoscope adjectives survive, and validate with a 80–120 word calibration paragraph (max 2–3 rounds).
- **Without samples:** build a provisional `voice-profile.md` from the register table and the 3 intake questions.
- Lock **invariants** (person, house mechanics, construct terms, `AVOID` bans) while preserving **rhetorical latitude** (`tight` | `balanced` | `expressive`) so prose does not flatten into a monotemperature register.

### Step 2 — Mechanical pre-pass (when files are local)

Run the bundled zero-dependency Python script from the skill directory on `.md`, `.tex`, `.txt`, `.docx`, or stdin (`-`):

```bash
# 1. Content pre-pass: flag 40+ word paragraphs with no visible evidence anchor
python3 scripts/prose_audit.py path/to/draft.md --claims

# 2. First-sentence skeleton: read paragraph openings in sequence for cohesion
python3 scripts/prose_audit.py path/to/draft.md --first-sentences

# 3. Bilingual anti-slop & rhythm audit (auto-detects Italian or English)
python3 scripts/prose_audit.py path/to/draft.md --lang auto
```

Treat script output as a **candidate list for editorial judgment**, never a blind find-and-replace or an authorship score. If the text is chat-only, apply the same checks manually.

### Step 3 — Layered top-down revision sweeps

Read `references/prose-and-anti-slop.md` and work top-down:

1. **Sweep 1 — Claim and evidence:** verify every substantive paragraph makes a real, supported point. Flag unsupported assertions rather than inventing specifics.
2. **Sweep 2 — Structure and progression:** inspect paragraph openings in sequence, cut swappable "mosaic" paragraphs and treadmill restatements, and on 3+ connected paragraphs break repeated mini-essay molds and didactic wrap-up closers.
3. **Sweep 3 — Clarity and syntax:** untangle bloated sentences, convert stacked nominalizations to full verbs, weave caveats into main clauses, and link sentences by topic–comment hooks instead of mechanical transitions (`Inoltre`, `Moreover`, `Furthermore`).
4. **Sweep 4 — Voice and register fit:** align with `voice-profile.md` (and surrounding approved sections) without flattening natural variation.
5. **Sweep 5 — Anti-slop and surface hygiene:** clear P0/P1 defects (chat residue, vague attributions, generic openings, antilingua, copula periphrases, *gerundite*, English calques in Italian, hedge stacks), evaluate P2 density signals in context (including the **Semantic Implication Test** for negative parallelisms like `non è X, ma Y` / `not just X, it's Y`), and verify house mechanics and Italian *puritas*.
