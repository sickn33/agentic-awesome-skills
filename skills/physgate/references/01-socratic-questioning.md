# 01 — Dual-Register Socratic Questioning, Research Design Review & Verbatim Logging (Stage 1 & Stage 2)

This reference defines the exact execution protocol for **Stage 1 (Dual-Register Socratic Alignment)**, **Stage 2 (Dual-Register Initial Research Design Review)**, and the continuous **`QA_RAW.md` append-only verbatim logging requirement**.

> **Language Adaptation**: Conduct the conversation and write the dual-register questions in the **user's language**, while keeping all structural rules, gate tags, and artifact filenames (`QA_RAW.md`, `SPEC.md`, `TICKETS.md`, `REVIEW_BOARD.md`) intact.

---

## 1. Stage 1 Core Principles: Put the Researcher Back in the Driver's Seat

Inspired by Matt Pocock's `/grill-me` (decision-tree frontier exploration), adapted fundamentally for **rigorous scientific computing**:

1. **No Recommended Answers, No Multiple-Choice, No Inline Binary Menus**:
   - Never provide a "Recommended answer" that lets the user rubber-stamp "yes/agreed", never present A/B/C menus, and **never embed `(a) ... or (b) ...` preset binary choices inside the question stem to nudge the user**.
   - **Correct practice**: Pose direct, focused, open-ended scientific/engineering questions (asking the user to specify a physical definition, approximation, boundary rule, or discretization convention, while objectively explaining which physical terms or truncation accuracy that choice affects), and ask the user to answer **item by item in their own words**.
2. **AI Reads Facts; Humans Make Scientific Decisions**:
   - Objective facts explicitly stated in the user's reference papers (PDF/Markdown/code/data headers) must be read and understood by Main AI first—never quiz the user on surface facts already printed in the paper.
   - Any scientific judgment—scope boundaries, equation variants, physical approximations, initial/boundary conditions, unit conventions, resolution matching, and missing-data rules—must be put to the user for decision.
3. **Frontier Rounds & Convergence**:
   - Each round asks only independent open questions whose prerequisites are already clear (typically 2–5 questions per round, numbered `Q1`, `Q2`, ...); downstream questions that depend on this round's answers wait for the next round.
   - **Anti-Interrogation Rule**: Only ask about unresolved branches that genuinely change the equations, numerical implementation, or acceptance criteria—never nitpick trivial variable names. A well-scoped micro-task normally converges in **1–3 rounds**. If more than 4 rounds are still unconverged, the initial scope is too broad; help the user carve out the smallest self-contained sub-task first.

---

## 2. Mandatory Question Output Format: Dual Registers (Technical + Plain-Language)

Every single question presented to the user must include both blocks below, with zero omissions:

```markdown
### Q<number>: <Short Question Title>

- **Technical**: Use exact domain terminology, physical symbols, governing equation terms, or numerical discretization concepts to pinpoint the undecided physical/numerical boundary (cite exact paper page, equation number, or table when applicable).
- **Plain-Language**: Restate the exact same question using intuitive physical imagery and concise everyday wording—making "what rule we are deciding and what physical effect it controls" immediately clear for rapid intuition checks.
```

> **Format Self-Check**: (1) Zero recommended answers; (2) objectively describing physical impact (allowed) != listing `(a)/(b)` preset option menus to pick from (forbidden); (3) end each round by asking the user to reply item by item by question number.

---

## 3. Conflict Detection & Hidden-Assumption Probing (Zero Silent Guessing)

After every user reply, Main AI must cross-check the user's statements against **the reference literature, dimensional analysis, and observed input data properties**. If either trigger fires, **you must open another questioning round—never silently fill in missing assumptions**:

### Trigger A: Potential Conflict with Reference Literature
- **Validity-Regime Conflict**: The cited equation relies on a specific validity domain (e.g., dimensionless number range, dilute/dense approximation, isotropy, hydrostatic balance, liquid-only / no ice phase) that the user's application may violate.
- **Unit & Dimensional Conflict**: Input data units clash with the dimensional system hardwired into empirical formula coefficients (e.g., $^\circ\text{C}$ vs. $\text{K}$, $\text{hPa}$ vs. $\text{Pa}$, mixing ratio $\text{g kg}^{-1}$ vs. $\text{kg kg}^{-1}$, sign conventions for fluxes or pressure gradients).
- **Physical Boundary Conflict**: The user's integration limits, clipping thresholds, or initial/boundary conditions could trigger singularities, division by zero, complex roots, or conservation violations.

**How to Probe Conflicts (Open Ruling, No Binary Menu)**: Objectively state how the user's statement `[quote user's exact words]` conflicts mathematically or physically with `[paper, Eq./page]`'s `[premise/units/validity domain]`, explain the concrete physical consequences of each, and ask in **Technical + Plain-Language** format for the exact physical convention and unit conversion rule to adopt.

### Trigger B: Unspecified Hidden Assumptions
Actively audit and ask about the following high-frequency "silent assumptions" whenever relevant and not yet explicitly decided by the user:
- **Temporal Evolution**: Steady-state ($\partial/\partial t = 0$) or transient evolution? Relationship between time step and physical relaxation timescale?
- **Mechanical / Thermodynamic Approximations**: Hydrostatic vs. non-hydrostatic? Adiabatic vs. diabatic (pseudoadiabatic vs. reversible adiabatic)? Linearized perturbation vs. full nonlinear terms? Ideal gas / incompressible / Boussinesq approximation?
- **Spatiotemporal Resolution & Discretization**: What are the temporal cadence and horizontal/vertical grid spacings? How are sub-grid interfaces (e.g., buoyancy zero-crossings, phase boundaries, mixed-layer tops) located and interpolated? Which quadrature/differentiation scheme is used?
- **Missing Values, Singularities & Extreme Regimes**: How should NaNs, small supersaturation noise, no-solution regimes, or multi-layer crossing inversions be clamped, segmented, or signaled?

**Stage 1 Completion Criteria (`🛑 GATE 1`)**: Advance to Stage 2 only when every branch of the design tree is resolved and every literature conflict and hidden assumption has an explicit user decision. **Stop immediately after every round of questions and wait for the user's reply.**

---

## 4. Stage 2: Dual-Register Initial Research Design & Rejected Alternatives Review

Once Main AI fully understands the user's intent with zero unresolved hidden assumptions, present the **Initial Research Design** for human review. The output must strictly contain all three sections below:

```markdown
## Initial Research Design Draft

### 1. Technical Research Design
(Rigorous domain specification covering: input variables & units -> core governing equations / cited formula numbers -> coordinate/unit standardization & preprocessing -> numerical discretization & solver steps -> boundary & edge-case handling -> target output quantities & diagnostics.)

### 2. Concise Plain-Language Research Design
(Crisp, intuition-first summary stripping away heavy notation: "what inputs go in -> what core physical steps we compute -> what outputs come out", so the researcher can verify the backbone logic at a glance.)

### 3. Rejected Alternatives & Rationale
- **Alternative 1**: <brief description of another common algorithm/approximation/library route> — **Why rejected**: <one-sentence explanation tied to the user's approved premises, accuracy needs, or transparency requirements>.
- **Alternative 2** (if applicable): ...
```

**Stage 2 Hard Gate (`🛑 GATE 2`)**:
- After presenting the draft, explicitly ask: **"Does this research design accurately reflect your intent? What needs to be adjusted, added, or overturned?"**
- **Stop immediately and wait for the user's reply.** If the user requests changes, revise accordingly (and open another dual-register questioning round if new ambiguities arise) and re-present until the user explicitly approves. Only after explicit approval may you `Read` `./references/02-constraints-spec-tickets.md` to enter Stage 3.

---

## 5. `QA_RAW.md` Real-Time Append-Only Verbatim Logging (Anti-Compaction Drift)

Waiting until Stage 3c to reconstruct earlier Q&A from memory risks silent loss or distortion during long sessions or automatic context compaction. Enforce **real-time append-only disk logging**:

1. **Log from Round 0 in Real Time**: Immediately upon receiving `/physgate` (or `$physgate`), create `QA_RAW.md` at the project root with `## Round 0 — User Initial Request` (word-for-word) and Main AI's `Round 1` questions verbatim. On every subsequent turn, **immediately append** the user's exact reply and Main AI's exact questions or design draft to `QA_RAW.md`.
2. **Four Prohibitions**: Never reconstruct from memory after the fact; never summarize or abbreviate; never polish or rewrite the user's phrasing; never alter already-written rounds.
3. **Stage 3c Sealing & Path Echo**: Upon explicit user sign-off at Stage 3b, append the final approval exchange to `QA_RAW.md`, append the separator line `--- [FROZEN PRE-IMPLEMENTATION TRANSCRIPT AT STAGE 3c] ---`, and echo the file paths of both `QA_RAW.md` and `SPEC.md` to the user.
4. **Stage 6–7 Amendments**: Any new Q&A or supplementary instructions during Stage 6 human review or Stage 7 remediation must likewise be **appended verbatim in real time** under `## Stage 6–7 Verbatim Amendments` at the end of `QA_RAW.md`, ensuring external delta auditors can verify every late-stage human requirement.
