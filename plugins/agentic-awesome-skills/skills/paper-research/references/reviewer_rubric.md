# Academic Peer-Review & Rebuttal Rubric

> **On-demand reference:** Load this file **only** when the user asks to critique a manuscript draft, simulate a rigorous peer review ("Reviewer 2"), audit camera-ready submission readiness, or write a structured author rebuttal.

## Ground Rules (Zero Fabrication)
- Base every critique and rebuttal claim strictly on the **provided manuscript text**, **real experiment logs/tables**, and **verified references** in `paper-research/references.bib`.
- Never invent peer-review scores, venue acceptance thresholds, missing baseline numbers, or unrun ablation results. When data is absent, state `[NOT PROVIDED IN DRAFT]` or mark it as an explicit action item for the author.
- Flag any citation that relies on an `abstract-only` source for quantitative numbers, or any citation marked `[RETRACTED]` (blocking integrity issue).

---

## 1. Novelty & Positioning Audit
- [ ] **Clear Delta vs. Closest Work:** Does the introduction explicitly distinguish the proposed method from the top 3–5 closest baselines in `paper-research/literature_matrix.md`?
- [ ] **Claim-to-Evidence Alignment:** Does every headline claim in the Abstract and Introduction map to a specific table, theorem, or figure in the Results section?
- [ ] **Non-Trivial Framing:** Is the contribution substantive (problem formulation, algorithmic insight, empirical discovery, or validated system) rather than minor hyperparameter tuning?
- [ ] **Scope Honesty:** Are assumptions, domain boundaries, and negative results stated transparently?

## 2. Baseline Completeness & Experimental Fairness
- [ ] **Strong, Recent Baselines:** Are current state-of-the-art methods (from the last 2–3 years) included alongside classic foundational baselines?
- [ ] **Equal Resource & Tuning Budget:** Are model size, training tokens/epochs, context budget, prompt complexity, and hyperparameter search effort comparable across proposed and baseline methods?
- [ ] **Consistent Data Splits & Leakage Checks:** Are train/validation/test splits identical across methods, with explicit contamination/leakage checks where pretrained models or web corpora are used?
- [ ] **No Cherry-Picked Metrics:** Are standard community metrics reported alongside any newly introduced metric?

## 3. Ablation & Methodological Rigor
- [ ] **Component Attribution:** Does each newly proposed module or loss term have a controlled ablation demonstrating its isolated contribution?
- [ ] **Complexity vs. Gain Tradeoff:** Are latency, memory, token cost, or training overhead quantified alongside accuracy/quality gains?
- [ ] **Sensitivity & Failure Analysis:** Are key hyperparameters swept, and are concrete failure modes or edge cases analyzed honestly?

## 4. Statistical Significance & Reproducibility
- [ ] **Variance & Multi-Seed Reporting:** Are mean ± standard deviation (or confidence intervals) reported across multiple seeds/runs rather than a single lucky run?
- [ ] **Significance Testing:** For narrow margins, is a suitable significance test (e.g., paired bootstrap, Wilcoxon, or McNemar) reported with exact test conditions?
- [ ] **Reproducibility Artifacts:** Are datasets, software versions, prompts, hyperparameters, hardware specs, and code/artifact availability documented clearly?

## 5. Limitation Transparency & Citation / Retraction Integrity
- [ ] **Dedicated Limitations Section:** Are key failure conditions, dataset biases, compute barriers, and external-validity threats explicitly discussed?
- [ ] **Zero Retracted Citations:** Confirm `python "<SKILL_DIR>/scripts/build_bib.py" --out-dir paper-research --verify-draft "<draft>"` exits `0` with **zero missing keys** and **zero `[RETRACTED]` citations**.
- [ ] **Source-Scope Compliance:** Confirm no quantitative results or experimental comparisons were extrapolated from `abstract-only` or unread `pdf-ready` papers.

## 6. Camera-Ready Submission Readiness
- [ ] **Pruned Bibliography:** Generate a clean submission-only `.bib` via `--prune-bib "<draft>"` (`paper-research/references_submission.bib`) with consistent citation formatting (`--style ieee|apa|acm`).
- [ ] **Link & Identifier Hygiene:** Run `--check-links` to catch broken DOIs/URLs and manually verify any `HTTP 403` publisher responses.
- [ ] **Systematic Review Reporting (if applicable):** Export `paper-research/prisma_summary.md` via `--export-prisma` to verify exact identification, deduplication, and inclusion counts.
- [ ] **Anonymization & Compliance:** Check double-blind anonymization (author names, repo URLs, acknowledgments, PDF metadata) and venue page/ethics limits.

---

## 7. Structured Peer-Review & Rebuttal Templates

### Simulated Peer Review ("Reviewer 2" Format)
1. **Summary (2–3 sentences):** Neutral restatement of problem, method, and main claim.
2. **Strengths (2–4 bullets):** Concrete, evidence-backed merits.
3. **Major Weaknesses (ranked by severity):** Cite exact section/table/claim; explain *why* it affects validity and *what* concrete evidence would resolve it.
4. **Minor Issues & Typos:** Clarity, notation, citation scope/retraction alerts, figure legibility.
5. **Questions for Authors:** Specific, answerable questions tied to the weaknesses above.

### Author Rebuttal Response Protocol
For each reviewer comment (`R1-W1`, `R1-Q1`, etc.), structure the response concisely:
- **Reviewer Point:** 1-line neutral paraphrase.
- **Direct Answer & Evidence:** Concise answer grounded strictly in existing draft results or newly provided author runs (never fabricate experimental numbers).
- **Planned Manuscript Revision:** Exact section/table/paragraph to update (e.g., *"We will add the sensitivity table to Section 4.3 and clarify the limitation in Section 6"*).
- **Tone Discipline:** Objective, appreciative, non-defensive, and strictly within venue character/word limits.

<details>
<summary><b>Tiếng Việt — Tóm tắt nhanh tiêu chí phản biện & rebuttal</b></summary>

- **Không bịa số liệu:** Mọi nhận xét phản biện và nội dung rebuttal phải bám sát bản thảo hiện có, kết quả thực nghiệm thật và nguồn đã xác minh trong `paper-research/references.bib`.
- **6 trục kiểm tra chính:** (1) Độ mới & so sánh với 3–5 bài gần nhất; (2) Tính công bằng của baseline & kiểm soát rò rỉ dữ liệu; (3) Ablation từng thành phần & phân tích ca lỗi; (4) Độ lệch chuẩn/nhiều seed, kiểm định ý nghĩa thống kê & khả năng tái lập; (5) Minh bạch hạn chế, tuyệt đối không trích bài `[RETRACTED]` và không suy diễn số liệu từ bài `abstract-only`; (6) Sẵn sàng camera-ready (`--verify-draft`, `--prune-bib`, `--check-links`, `--export-prisma`).
- **Cấu trúc phản hồi Rebuttal:** Với từng ý `R1-W1`, trình bày 3 phần gọn: *Tóm tắt ý phản biện* → *Trả lời trực tiếp kèm bằng chứng thật* → *Vị trí chỉnh sửa cụ thể trong bản thảo*.

</details>
