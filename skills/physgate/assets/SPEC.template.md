# SPEC.md — Frozen Task Specification Contract (PhysGate)

- **Task Title**: `<Scientific micro-task title>`
- **Frozen Timestamp**: `<YYYY-MM-DD HH:MM:SS>`
- **Approval Status**: `FROZEN AT STAGE 3c (Explicitly signed off by the human researcher)`
- **Linked Verbatim Transcript**: [`./QA_RAW.md`](./QA_RAW.md)

> **Immutability Clause**: This contract is frozen verbatim at the exact moment the human researcher signs off on the Final Research Design + Physics Constraints Table. Except for explicit human amendments appended to Section 6 during Stage 7, the executor AI is strictly prohibited from altering scope, swapping physical approximations, or loosening any a priori test tolerance after inspecting runtime results.

---

## 1. Scientific Micro-Task Scope

- **Core Scientific / Computational Question**: `<One-sentence precise definition of the micro-task>`
- **In-Scope**:
  - `<In-scope deliverable 1>`
  - `<In-scope deliverable 2>`
- **Out-of-Scope**:
  - `<Explicitly excluded items to prevent scope creep>`

---

## 2. Original Reference Literature & Input Data Anchors

| Category | Original File Path (Absolute / Relative) | Key Equation Numbers / Pages / Variables | Original Units & Coordinate Conventions |
| :--- | :--- | :--- | :--- |
| Reference 1 | `<path/to/paper1.pdf>` | `<e.g., Eq. (10), p. 1047>` | `<e.g., T: K, p: hPa>` |
| Input Data 1 | `<path/to/data.csv>` | `<Variables, dimensions, spatiotemporal resolution>` | `<Raw units & missing-value sentinel>` |

---

## 3. Human-Approved Assumptions & Literature Conflict Rulings

| ID | Decision Point / Literature Conflict / Hidden Assumption | Human Final Ruling (`QA_RAW.md` Reference) | Mathematical & Code Realization |
| :--- | :--- | :--- | :--- |
| `A-01` | `<e.g., Steady-state / hydrostatic balance / latent heat treatment>` | `<Quote human ruling, citing Round X QY>` | `<Exact equation term & parameter values>` |
| `A-02` | `<e.g., Grid resolution & cross-level interpolation scheme>` | `<Quote human ruling, citing Round X QY>` | `<e.g., linear interpolation in ln(p)>` |
| `A-03` | `<e.g., Unit conflict ruling / NaN & no-solution behavior>` | `<Quote human ruling, citing Round X QY>` | `<Exact conversion factor & None/NaN/exception rule>` |

---

## 4. Final Research Design (Dual Registers)

### 4.1 Technical Specification
`<Complete, rigorous scientific computation pipeline: input preprocessing & unit standardization -> core governing equations & discretization -> step-by-step solver algorithm -> boundary & singularity handling -> output quantities & diagnostics>`

### 4.2 Concise Plain-Language Summary
`<Crisp, intuition-first summary of "what inputs go in -> what core physical steps we compute -> what outputs come out" so domain intuition aligns 1-to-1 with technical details>`

### 4.3 Rejected Alternatives & Rationale
- **Alternative 1**: `<Brief description of rejected route>` — **Why rejected**: `<Rationale grounded in approved assumptions and verification requirements>`
- **Alternative 2** (if applicable): `<Brief description>` — **Why rejected**: `<Rationale>`

---

## 5. First-Principles Physics Constraints & Automated Test Anchors

> **Mandatory Enforcement & Anti-Rubber-Stamp Terms**:
> 1. Every `PC-XX` row below must be implemented as an executable automated test returning a non-zero exit code on failure (default path: `tests/test_physics_constraints.py`);
> 2. Reference ground truths must derive from **independent analytical limits, conservation identities, physical inequalities, published benchmarks, or independent differential formulations**, with independence tier explicitly documented—never test the solver against its own output or allow vacuous zero-value passes;
> 3. Re-run the entire table and paste real measured logs after Stage 4 initial completion, Stage 6 remediation, and Stage 7 human amendments.

| Constraint ID | Constraint Name & Independence Tier | Physical Meaning (Technical + Plain-Language) | Test Case Construction & Exact Mathematical Criterion | A Priori Strict Tolerance | Automated Test Script & Function |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PC-01` | `<e.g., Units, Bounds & Order of Magnitude [Physical Inequality]>` | `<Technical + Plain-Language>` | `<Input setup + bounds & magnitude inequality>` | `<e.g., 0 <= Y < Y_max, finite>` | `<tests/test_physics_constraints.py::test_pc01_...>` |
| `PC-02` | `<e.g., Degenerate Analytical Limit [Exact Analytical Truth]>` | `<Technical + Plain-Language>` | `<Both pointwise profile & integral assertions>` | `<e.g., max\|ΔT\| < 1e-12 K and \|err\| < 1e-10>` | `<tests/test_physics_constraints.py::test_pc02_...>` |
| `PC-03` | `<e.g., Published Benchmark / Independent ODE Check>` | `<Technical + Plain-Language; note shared vs. independent assumptions>` | `<Published reference table or independent solver comparison>` | `<A priori theoretical error bound>` | `<tests/test_physics_constraints.py::test_pc03_...>` |
| `PC-04` | `<e.g., Physical Perturbation Monotonicity [Thermodynamic Law]>` | `<Technical + Plain-Language>` | `<Sign and magnitude of response under controlled perturbation>` | `<e.g., ΔY > 0 within expected scale>` | `<tests/test_physics_constraints.py::test_pc04_...>` |

---

## 6. Stage 7 Human Amendments & Revision Log

> *At initial freeze (Stage 3c), this section is marked `None (Initial Freeze)`. Only when the human researcher introduces supplementary physical conditions or revisions in Stage 7 are entries appended here (with verbatim Q&A simultaneously appended to `QA_RAW.md`) alongside matching new automated tests.*

| Timestamp | Amendment ID | Human Supplementary Physical Condition / Revision (`QA_RAW.md` Pointer) | Added / Updated Test Criterion & Function |
| :--- | :--- | :--- | :--- |
| `<Initial Freeze>` | `—` | `None (Initial Freeze)` | `—` |
