# 02 — Physics Constraint Anchoring, Contract Freeze, Slicing & Worktree Isolation (Stage 3 & Stage 4)

This reference defines the execution protocol for **Stage 3 (Co-Creating Physics Constraints & Freezing the Contract)** and **Stage 4 (`TICKETS.md` Vertical Slicing, Git Worktree Isolation & Physics Self-Verification)**.

---

## 1. Stage 3a: Human-in-the-Loop First-Principles Physics Anchoring

After the user approves the Stage 2 initial research design, Main AI **must not write production code yet**. First, distill candidate **first-principles physical constraints (Test Anchors)** grounded in the approved design for the user to review and extend.

### Five Dimensions of Physics Constraints
1. **Dimensional Homogeneity & Unit Consistency**: Every term in every equation is dimensionally consistent; constants and unit conversions are unambiguous; outputs lie in physically realistic orders of magnitude.
2. **Conservation Laws & Budget Closure**: Residuals for mass, energy, momentum, moisture/species moles, or probability normalization over a closed system/domain stay below a specified numerical tolerance $\epsilon$.
3. **Physical Bounds, Positivity & Sentinel Discipline**: Hard physical invariants such as absolute temperature $T > 0\ \text{K}$, pressure $p > 0$, concentration/mixing ratio/optical depth $\ge 0$, and non-negative variance/spectral energy density (never use `0.0` as a sentinel for undefined pressure or absolute temperature; return `None`/`NaN` or raise an explicit exception).
4. **Analytical Limits, Published Benchmarks & Independent Formulations**:
   - When a coupling term vanishes or a canonical stratification is supplied, the numerical solver must converge to the exact analytical limit (assert both pointwise profile error and integrated diagnostics to prevent vacuous all-zero passes).
   - When validating against published literature tables or an independent differential formulation, explicitly document the **benchmark independence tier** in `SPEC.md` (e.g., independent published experimental/tabulated benchmark vs. independent ODE solver sharing the same empirical equation of state) together with the a priori theoretical error bound.
5. **Physical Monotonicity & Perturbation Sign**: Applying controlled physical perturbations (e.g., moistening, warming, doubling damping) must change outputs with the physically required sign and order of magnitude.

### Presentation & Consultation Format (`🛑 GATE 3a`)
- List every candidate constraint item by item (**Constraint ID `PC-01`..., physical meaning in Technical + Plain-Language registers, proposed a priori automated numerical criterion and tolerance**).
- Ask the user explicitly: **"Above are the candidate first-principles physics constraints and a priori tolerances derived from our research design. Please review: which ones should be adjusted or removed, and based on your domain expertise, what additional physical laws, boundary criteria, or literature benchmarks should we include?"**
- Explicitly commit that every finalized constraint will be implemented as an **executable, non-circular automated test** with real passing logs presented.
- **Stop immediately and wait for the user's reply.**

---

## 2. Stage 3b & 3c: Final Design Sign-Off & Immediate Dual-Contract Freeze

### Stage 3b: Present Final Research Design + Physics Constraints Table (`🛑 GATE 3b`)
After receiving the user's constraint feedback (opening another dual-register questioning round per `01` if any new threshold or definition is ambiguous), present the unified package:
1. **Final Research Design** (**Technical**, **Concise Plain-Language**, and **Rejected Alternatives**);
2. **Final Executable Physics Constraints Table** (each row containing unique ID `PC-XX`, exact mathematical expression, test case construction, a priori pass tolerance, and benchmark independence tier).

Request final sign-off explicitly: **"Please confirm whether this Final Research Design + Physics Constraints Table is formally approved. Once you confirm, I will immediately freeze `SPEC.md` and the verbatim `QA_RAW.md` on disk and proceed to ticket slicing and implementation."**
- **Stop immediately and wait for explicit user sign-off.**

### Stage 3c: Freeze `SPEC.md` & Seal `QA_RAW.md` Immediately Upon Sign-Off
In the very same turn that the user grants sign-off, **write/seal both baseline contract files on disk and echo their paths to the user**:
1. **`SPEC.md` (Frozen Task Contract)**: `Read` [`../assets/SPEC.template.md`](../assets/SPEC.template.md) and write the task scope, reference anchors, all approved assumptions, dual-register final research design, rejected alternatives, and every `PC-XX` constraint verbatim into `<project_root>/SPEC.md`. Without explicit human authorization in Stage 7, never alter the scope or loosen any a priori tolerance after seeing runtime numbers.
2. **`QA_RAW.md` (Sealed Pre-Implementation Verbatim Log)**: Verify that `<project_root>/QA_RAW.md` contains every turn from `Round 0` onward without omission, append the Stage 3b sign-off exchange verbatim, and append `--- [FROZEN PRE-IMPLEMENTATION TRANSCRIPT AT STAGE 3c] ---` (never reconstruct earlier turns from memory at Stage 3c).

---

## 3. Stage 4a: Lightweight Vertical Slicing (`TICKETS.md`)

Following Matt Pocock's `/to-tickets` **Tracer-Bullet Vertical Slicing** and explicit dependency graph (`Blocked by`), `Read` [`../assets/TICKETS.template.md`](../assets/TICKETS.template.md) and create `<project_root>/TICKETS.md` from `SPEC.md`:

1. **Strictly 2–4 Slices**: Keep scientific micro-tasks to **2–4 dependency-ordered vertical slices**—never fragment a small scientific workflow into 8+ trivial tickets.
2. **End-to-End Independently Verifiable**: Each slice delivers an executable, testable vertical capability; explicitly declare runtime dependencies (`requirements.txt` or `pyproject.toml`) in the first slice so any clean environment can reproduce results.
3. **Explicit Blocking Edges (`Blocked by`)**: Mark which slices have `None` prerequisites (eligible for parallel execution) and which must wait for upstream slices to merge.

---

## 4. Stage 4b: Git Baseline Commit & `git worktree` Isolation Protocol

Whether the workspace is brand-new or an existing Git repository, **commit the frozen contract baseline on a new integration branch before creating worktrees**, ensuring `git worktree add` checks out `SPEC.md`/`QA_RAW.md`/`TICKETS.md` cleanly and never sweeps unrelated user changes into commits:

### Step 1: Repository Hygiene, Git Identity & `.gitignore` Safety Preflight
1. **Initialize Git if Needed**: If `git rev-parse --is-inside-work-tree` fails, run `git init -b main` at `<project_root>`.
2. **Dirty Worktree Protection**: On an existing repo, run `git status --porcelain` first. If unrelated uncommitted user edits exist, **never run `git add -A` and never reset/overwrite user work**—ask the user how to proceed (e.g., user commits/`git stash`, or confirm staging only the PhysGate contract files).
3. **Git Commit Identity Check**: Verify `git config user.name` and `git config user.email` are non-empty; if unset, abort and ask the user to configure Git identity—never forge an identity or skip the baseline commit.
4. **Ignore `.worktrees/` and `.physgate_reviews/` Safely**:
   - If no `.gitignore` exists, create one containing `__pycache__/`, `.pytest_cache/`, `.venv/`, `.worktrees/`, `.physgate_reviews/` and stage it in Step 2.
   - If `.gitignore` exists and is clean (`git diff --quiet -- .gitignore && git diff --cached --quiet -- .gitignore`), append missing entries and stage it in Step 2.
   - If `.gitignore` already has uncommitted user edits, **do not touch or `git add .gitignore`**; write `.worktrees/` and `.physgate_reviews/` to `.git/info/exclude` instead.

### Step 2: Create Integration Branch & Commit Frozen Baseline (Never Force-Reset Existing Branches)
Check whether `physgate/<task-slug>` already exists (`git show-ref --verify --quiet refs/heads/physgate/<task-slug>`): if so, ask the user or choose a versioned suffix (e.g., `physgate/<task-slug>-v2`)—**never run `git checkout -B` to silently clobber an existing branch**. Then branch cleanly, stage only the contract files (plus `.gitignore` only if newly created or safely updated above), and verify `HEAD`:
```bash
git switch -c physgate/<task-slug>
git add SPEC.md QA_RAW.md TICKETS.md
# Only if Step 1.4 created or safely updated a clean .gitignore: git add .gitignore
git commit -m "chore(physgate): freeze SPEC.md, QA_RAW.md, and TICKETS.md baseline"
git rev-parse --verify HEAD
```

### Step 3: Mandatory Per-Slice `git worktree` Isolation & Absolute Paths for Untracked Inputs
- **Every slice must be implemented in its own dedicated branch and `git worktree`** (whether parallel Ready Frontier slices or sequential slices, strictly one worktree per ticket for clean isolation and rollback):
  ```bash
  git worktree add -b physgate/t1-<slug> .worktrees/t1-<slug> physgate/<task-slug>
  ```
- **Absolute Paths for Untracked Data/Papers**: Because `git worktree` only checks out committed tracked files, local untracked datasets (`data/`) or reference PDFs (`refs/*.pdf`) will not exist under `.worktrees/t1-<slug>/`. When dispatching a slice sub-agent, pass the **real absolute paths** of untracked inputs (or commit small sample fixtures with user consent) and require the sub-agent to write code and tests **only inside its assigned worktree** and commit to its slice branch.
- Merge completed slice branches back into `physgate/<task-slug>` in `TICKETS.md` dependency order, resolve any conflicts cleanly, and remove temporary worktrees (`git worktree remove .worktrees/t1-<slug>`).

---

## 5. Stage 4c: Non-Circular Physics Constraint Tests & First Empirical Self-Check

1. **Codify Every `PC-XX`**: Every single `PC-XX` constraint frozen in `SPEC.md` must be implemented in an automated test script (e.g., `tests/test_physics_constraints.py`, returning a non-zero exit code on failure).
2. **Anti-Rubber-Stamp Discipline**: Assertion tolerances must strictly match `SPEC.md`'s a priori values. Reference truths must come from independent analytical limits, conservation identities, physical inequalities, published benchmarks, or independent differential solvers—**never compare the solver against its own output**. Any test pass counts or error metrics rendered on diagnostic plots must be **computed dynamically from live test/solver execution**, never hardcoded `"PASS"` string literals.
3. **Run First Pass & Persist Real Logs**: Execute the solver and test suite (`python -m pytest -v`) inside the declared runtime environment (e.g., Python `>= 3.10` `conda`/`venv`/`uv`), saving first-pass outputs and full terminal logs (e.g., `results/physics_test_stage4.log`). Only after all tests empirically `PASS` may you `Read` [`../references/03-independent-review.md`](../references/03-independent-review.md) to enter **Stage 5 Independent Cross-Family Blind Review**.
