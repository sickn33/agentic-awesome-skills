# 03 — Zero-Contamination Cross-Family Blind Review, Clerk Synthesis & Dual-Loop Remediation (Stage 5 – Stage 7)

Drawing on and strengthening the cross-model independent review protocol from [ARIS (Auto-claude-code-research-in-sleep)](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep), this reference defines the strict execution rules for **Stage 5 (Cross-Family Blind Review & Clerk Synthesis)**, **Stage 6 (First Remediation, Delta Re-Audit & Human Review)**, and **Stage 7 (Human Amendments & Final Verified Delivery)**.

---

## 1. Reviewer Seat Iron Rules: Main AI Recusal + Pairwise Distinct Families + Fail-Closed

### 1.1 Total Recusal of Main AI
- **Main AI must never participate as a reviewer.** Main AI acts strictly as the audited executor and mechanical courier of raw file paths—it has zero authority to review or score its own code or to inject rebuttals into the blind review board.

### 1.2 Pairwise Distinct Foundation Model Families (Tracing Fine-Tunes, Distillations & Proxy Aliases)
Joint blind review requires **at least 2 external review agents** (if the project configures $K \ge 2$ reviewer seats, **all $K$ seats are mandatory**), and their **actual underlying foundation model families** must be pairwise distinct:

- **Illustrative Base Model Families (verify exact live model IDs via host `models` listings)**:
  - `anthropic` (e.g., Claude Opus / Claude Sonnet series)
  - `google` (e.g., Gemini series)
  - `minimax` (e.g., MiniMax M3 series)
  - `openai` (e.g., GPT / Codex / GPT-OSS series)
  - `deepseek` (e.g., DeepSeek series)
  - `xai` (e.g., Grok series)
  - `qwen`, `moonshot` (Kimi), `zhipu` (GLM), etc.
- **Hard Inequalities (both must hold simultaneously)**:
  1. $\text{Family}(\text{Reviewer}_i) \neq \text{Family}(\text{Main AI})\ \ (\forall i)$ — no reviewer may share Main AI's base family;
  2. $\text{Family}(\text{Reviewer}_i) \neq \text{Family}(\text{Reviewer}_j)\ \ (\forall i \neq j)$ — no two reviewers may share a base family.
- **Anti-Disguised Homogeneity (Transport != Family; Trace Lineage)**:
  1. **CLI / Transport Shell != Model Family**: `OpenCode`, `Codex`, `Claude Code`, or API proxies are transport wrappers only—never infer model family from the CLI binary name! For example, `Claude Code` routed to `MiniMax M3` has base family `minimax` (not `anthropic`); `Codex` routed to `Gemini` has base family `google` (not `openai`).
  2. **Fine-Tunes & Distillations Map to Base Lineage**: Any model fine-tuned or distilled from an open base (e.g., Qwen, Llama, DeepSeek) belongs to its **original foundation family**. If base lineage cannot be verified (`unknown`), cross-family independence is unproven and must fail closed.

### 1.3 Explicit Read-Only Invocation, Preflight Evidence & Fail-Closed Circuit Breaker (Zero Roleplay)
Before launching blind audits, verify connectivity and real model identity for **every configured external seat** (recommended per-audit timeout: `300s`–`600s`). **Every reviewer invocation must explicitly enforce read-only mode / read-only tools**—never grant write permissions to blind auditors:
- **Standard Explicit Read-Only Non-Interactive Templates** (replace `<model_id>` and `<provider>/<model>` with live verified IDs on the host):
  - **Gemini CLI** (read-only planning mode): `gemini -p "$(cat .physgate_reviews/review_prompt.txt)" -m "<model_id>" > ".physgate_reviews/raw_reviewer_A.md"`
  - **Codex CLI** (explicit `-s read-only` sandbox): `codex exec -s read-only -C "<project_root>" -m "<model_id>" -o ".physgate_reviews/raw_reviewer_B.md" - < ".physgate_reviews/review_prompt.txt"` (record echoed `model:` and `provider:` session headers)
  - **OpenCode CLI** (explicit `--agent plan` read-only planning agent, supporting MiniMax / DeepSeek / etc.): check `opencode models` first, then run `opencode run --agent plan -m "<provider>/<model>" "$(cat .physgate_reviews/review_prompt.txt)" > ".physgate_reviews/raw_reviewer_B.md"`
  - **Claude Code CLI** (`--permission-mode plan` + read-only tools, saving `.json` metadata and extracting `.md` body so the Clerk can inspect uniform `raw_reviewer_<seat>.md` files): `cat ".physgate_reviews/review_prompt.txt" | claude -p --permission-mode plan --tools "Read,Grep,Glob" --output-format json > ".physgate_reviews/raw_reviewer_C.json"` followed by `python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); open(sys.argv[2],"w").write(d["result"])' .physgate_reviews/raw_reviewer_C.json .physgate_reviews/raw_reviewer_C.md`
- **Preflight Evidence & Gateway Honesty Boundary**: Paste each seat's real echoed model identity (session header `model:`/`provider:` or `modelUsage` in `raw_reviewer_*.json`) into `REVIEW_BOARD.md` Section 1—never pre-fill `PASS`. Note that client echoes reflect what the endpoint claims; if an opaque third-party relay hides the true base lineage, classify it as `unknown` and trip the fail-closed breaker.
- **Fail-Closed Circuit Breaker**: If **any mandatory external reviewer seat** is uninstalled, disconnected, fails authentication, times out, returns empty/error output, or fails to form `>= 2` pairwise distinct families distinct from Main AI—**abort immediately and report the exact failed command, exit code, and raw stderr/error to the user**.
- **Absolute Prohibition**: Under no circumstances may Main AI **roleplay reviewers, split into multiple personas, fabricate critiques, or spawn same-family local sub-agents masquerading as independent cross-family auditors**.

---

## 2. Zero-Contamination Raw File Path Dispatch Protocol

When feeding materials to external reviewers, Main AI **must never rewrite, trim, summarize, or overwrite any original file**. If user reference papers live outside `<project_root>`, verify the reviewer's read-only sandbox can access them (or place an unmodified read-only copy/symlink in `<project_root>/refs/` while noting the original path) so reviewers read primary sources directly.

### Mandatory Raw Absolute File Path Manifest (All 4 Categories Required)
1. **Original Reference Literature & Input Data**: All paper PDFs / Markdown / docs and raw input datasets supplied by the user;
2. **Verbatim Q&A Transcript**: `<project_root>/QA_RAW.md`;
3. **Frozen Contract & Slice Plan**: `<project_root>/SPEC.md`, `<project_root>/TICKETS.md`;
4. **Implementation, Physics Tests & First-Pass Artifacts**: All solver source files, **automated physics constraint test scripts**, first-pass result artifacts, and Stage 4 empirical test logs.

### Strictly Forbidden Contamination
- ❌ Main AI's own **summaries or paraphrases** of task background, equations, or code logic;
- ❌ Main AI's **interpretations, qualitative conclusions, or self-praise** about results;
- ❌ **Leading questions** (e.g., "Is this approximation reasonable?");
- ❌ Other reviewers' reports (strict blind isolation during initial audit).

### Standard Neutral Dispatch Prompt Template (Apply Mechanically; Replace Paths Only)

```text
You are a rigorous, skeptical independent scientific computing and physics reviewer conducting a blind audit of the following research micro-task.
Read every original file listed below directly from disk. Do not rely on any secondhand summary; cross-verify everything from primary sources.

[RAW ABSOLUTE FILE PATH MANIFEST]
1. Original Reference Literature & Input Data:
   - <path list>
2. Complete Verbatim Human–AI Q&A Transcript:
   - <project_root>/QA_RAW.md
3. Frozen Task Contract & Slice Plan:
   - <project_root>/SPEC.md
   - <project_root>/TICKETS.md
4. Implementation Code, Physics Constraint Tests & Stage-4 Outputs:
   - Solver code: <source file path list>
   - Physics constraint test scripts: <test script path list>
   - First-pass results & test logs: <output and log path list>

[MANDATORY AUDIT DIMENSIONS]
1. Intent & Literature Fidelity: Cross-check the original literature, QA_RAW.md, and SPEC.md against the code. Verify whether every human-approved assumption, formula, unit conversion, coordinate convention, and boundary condition is faithfully implemented with zero distortion or omission.
2. Scientific Computing & Numerical Correctness: Audit discretization, quadrature/differentiation stencils, interpolation, array indexing, physical constants, and extreme/missing-value edge cases line by line for physical or software defects.
3. Dedicated Audit of Physics Constraint Tests (Anti-Rubber-Stamp Check): Verify whether the test suite rigorously and completely tests every PC-XX constraint in SPEC.md. Actively hunt for overly loose tolerances, tautological assertions, vacuous passes, circular self-testing (using solver output as ground truth), hardcoded "PASS" plot labels, skipped edge cases, or untested constraints.

Output your complete independent audit report clearly listing:
- Every concrete defect graded as [Fatal / Major / Minor], citing exact file path, line numbers, and physical/mathematical evidence;
- An explicit verdict on whether the physics constraint test suite contains any rubber-stamp tests or coverage gaps;
- Concrete, verifiable remediation requirements.
Note: This is a strictly read-only audit. Do not modify any project file.
```

---

## 3. Mandatory Raw Archiving & `REVIEW_BOARD.md` Parallel Blind Protocol

1. **Initialize Review Board**: `Read` [`../assets/REVIEW_BOARD.template.md`](../assets/REVIEW_BOARD.template.md), create `<project_root>/REVIEW_BOARD.md`, and fill in Main AI and each external reviewer's channel, verified underlying model family, and **real preflight echo evidence**.
2. **Parallel Blind Audit & Mandatory Raw Disk Archive**: Launch all external reviewers in parallel. **Persist each reviewer's completely raw unmodified output to `.physgate_reviews/raw_reviewer_<seat>.md` first**, then copy the entire text **byte-for-byte into the corresponding seat block in `REVIEW_BOARD.md` Section 3** (extend `3.3`, `3.4`, ... if 3+ seats are configured).
3. **Zero-Interference Ban**: Main AI must never insert replies, rebuttals, annotations, truncations, or wording edits inside `REVIEW_BOARD.md`.

---

## 4. Independent Non-Voting "Clerk" Sub-Agent Verbatim Synthesis Protocol

Once all external blind reports are archived on disk, Main AI **must not summarize the reviews itself**. Spawn a dedicated **Clerk sub-agent with a fresh, isolated context window** (if the host cannot spawn an isolated sub-agent, either trip the circuit breaker or run a clean non-interactive read-only CLI invocation for this pure collation task—never let Main AI summarize critiques of its own code):

- **Non-Voting Role**: The Clerk adds zero personal technical critiques and makes zero value judgments.
- **Dual-Source Integrity Cross-Check (Anti-Truncation / Anti-Tampering)**: The Clerk must read **both `.physgate_reviews/raw_reviewer_*.md` (plus `.json` metadata if present), `REVIEW_BOARD.md`, and `SPEC.md`**, verify line counts and byte counts seat by seat to prove `REVIEW_BOARD.md` Section 3 matches every `raw_reviewer_<seat>.md` with zero omissions, and record the verified line/byte receipt in `REVIEW_BOARD.md` Section 4.
- **Verbatim Quote Collation (Zero Dilution)**: Write the organized **Joint Action Items** into `REVIEW_BOARD.md` Section 4 (or `JOINT_ACTION_ITEMS.md`), preserving each reviewer's **original severity grade, exact `file:line`, and verbatim critique quote**:
  1. **Mandatory Physics Test Suite Fixes** (verbatim quotes of every rubber-stamp, vacuous assertion, loose tolerance, or coverage gap);
  2. **Mandatory Scientific Code & Physics Logic Fixes** (grouped by `Fatal / Major / Minor`; 100% retention even for issues raised by a single reviewer—never drop minority findings);
  3. **Verbatim Side-by-Side Disagreements**: Where reviewers disagree or give conflicting recommendations, quote each seat verbatim side by side—never smooth over disagreements.

---

## 5. Stage 6: First Remediation, Mandatory Delta Blind Check, Empirical Re-Run & Human Review (`🛑 GATE 4`)

1. **Fix Tests First, Then Solver; Never Relax Tolerances**:
   - Whenever Joint Action Items flag weak or missing physics tests, **tighten/add the test assertions first** (confirming they catch the bug), then fix the solver code.
   - **Anti-Relaxation Rule**: Without explicit human approval, Main AI **must never loosen `SPEC.md` tolerances, delete assertions, or comment out failing tests in Stage 6**.
2. **Mandatory Read-Only Delta Blind Check (Zero Exceptions)**:
   - Whenever Stage 6 modifies **any solver code, `PC-XX` test script, or `SPEC.md` entry**, Main AI **must** re-dispatch the updated raw file paths (plus `git diff` scope, with zero Main AI self-praise) to the original external cross-family reviewer seats for a read-only delta verification, appending their verbatim responses to `REVIEW_BOARD.md` Section 5 (Main AI may never decide "the edit is tiny, skip re-audit").
3. **Mandatory Full Re-Run & Pasted Real Logs**: Regenerate results and figures, **run the entire automated physics constraint test suite** (saving `results/physics_test_stage6.log`), and **paste the exact test command, measured `PC-XX` values, and full passing output** when reporting to the user.
4. **Submit for Human Review (`🛑 GATE 4`)**: Present the item-by-item fix mapping, delta blind audit receipts, verbatim disagreements (if any), empirical test logs, and updated results; invite the user to review and **supply any missing or refined physical conditions**; **stop immediately and wait for the user's reply**.

---

## 6. Stage 7: Human Amendments, Final Delta Re-Audit & Verified Closure

1. **Real-Time Verbatim Append to `QA_RAW.md` + Update `SPEC.md` & Tests**:
   - Immediately append every Stage 6–7 user amendment and clarifying exchange verbatim to `QA_RAW.md` under `## Stage 6–7 Verbatim Amendments`.
   - Record all new/revised constraints (e.g., `PC-NEW-01`) in `SPEC.md` Section 6 and implement them as new non-circular automated test functions (never loosening prior `PC-XX` thresholds).
2. **Final Fixes & Mandatory Read-Only Delta Blind Check**: After updating code and outputs, any modification to solver code, `PC-XX` / `PC-NEW-XX` tests, or `SPEC.md` **must pass another read-only delta blind check** by the original external cross-family reviewers (appended verbatim to `REVIEW_BOARD.md` Section 5).
3. **Final Empirical Closure (No Verbal Sign-Offs)**: **No matter how small the final edit, re-run the entire physics constraint test suite** (all original `PC-XX` + all new `PC-NEW-XX`), save `results/physics_test_final.log`, and **paste the complete passing test output and measured numbers** in the final response until the user confirms completion.
