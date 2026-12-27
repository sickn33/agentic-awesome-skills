<p align="right"><a href="#english-reference">English</a> | <a href="#tiếng-việt">Tiếng Việt</a></p>

<a id="english-reference"></a>

# Academic Paper Outline, Novelty Report Template & Pre-Submission Checklist

> **Usage:** Load this reference during **Phase 3 (Novelty Report)** and **Phase 4 (Academic Writing)**. Every empirical claim and citation must trace strictly to verified entries in `paper-research/<topic-slug>/exports/references.bib`.
> - **Anti-Sprawl Rule:** Always update/overwrite `paper-research/<topic-slug>/<topic-slug>_report.md` in place (never create extra loose reports such as `novelty_v2.md` or `gap_analysis.md`). Only create files in `paper-research/<topic-slug>/drafts/` when the user explicitly requests drafting a section or paragraph.
> - **Chat Presentation Rule:** Never dump long reports or full matrices into chat — present only a concise overview, top 3–5 closest papers (with 1–2 relevance points + 1 IEEE reference line each), verification status, and a Clean Closing Note with **1 bullet per created file** (short description in parentheses; omit `.cache/` and `*_log.md`):
>   - **VI:** `Danh sách đầy đủ và file trích dẫn đã được lưu trong paper-research/<topic-slug>/:` → bullets for `<topic-slug>_matrix.md` (bảng tổng hợp toàn bộ bài báo kèm tóm tắt, phương pháp, hạn chế và mức độ liên quan), `<topic-slug>_report.md` (báo cáo phân tích tổng quan, bảng so sánh 7 cột và các khoảng trống nghiên cứu), `exports/references.bib` (file trích dẫn chuẩn BibTeX để nhập vào Zotero hoặc dùng với LaTeX).
>   - **EN:** `The full list and citation files have been saved in paper-research/<topic-slug>/:` → bullets for `<topic-slug>_matrix.md` (summary table of all retrieved papers with methods, limitations, and relevance), `<topic-slug>_report.md` (synthesis report with the 7-column comparison table and research gaps), `exports/references.bib` (canonical BibTeX citation file for Zotero or LaTeX).
>
> **Language Policy (`vi` / `en`):** Adapt section prose and analytical commentary in `<topic-slug>_report.md`, `<topic-slug>_matrix.md`, and `drafts/` to the primary language of the user's prompt (Vietnamese academic prose when prompted in Vietnamese, English academic prose when prompted in English, or the user's explicit language instruction). Even in Vietnamese outputs, **preserve verbatim** original paper titles, author names, venues, `cite_key`, `source_scope` (`full-text` / `abstract-only`), and standard technical terms. Never translate metadata in `exports/references.bib` or `exports/papers.ris`.

---

> **IEEE Reference Rule:** Include a real-metadata-only IEEE-style reference line (`[STT/Key] Authors, "Title," Venue, vol. X, no. Y, pp. Z, Month Year.`) synchronized with `cite_key` in `paper-research/<topic-slug>/exports/references.bib` for every paper listed in `<topic-slug>_matrix.md`, reports, drafts, or chat introductions. Omit any missing field (vol/no/pp/month); never fabricate or guess missing values.

## 1. Template: `paper-research/<topic-slug>/<topic-slug>_report.md`

Use this structure when evaluating a user's research idea against retrieved literature:

```markdown
# Novelty & Research Gap Report

**Date:** YYYY-MM-DD  
**Proposed Idea (1-2 sentences):** <Concise restatement of the user's idea>  
**Search Queries Executed:**
- Query 1: `<query>` (Sources: arXiv, OpenAlex, Crossref; Retrieved: N)
- Query 2: `<query>` (Sources: ...; Retrieved: N)

## 1. Executive Novelty Verdict
- **Estimated Overlap Level:** `High (Likely Duplicate)` | `Moderate (Incremental Overlap)` | `Low (Distinct / Promising Gap)` | `Inconclusive (Insufficient Retrieved Evidence)`
- **Core Differentiator:** <What genuinely separates this idea from retrieved prior art, or why it overlaps>
- **Key Risk:** <Biggest threat to novelty or empirical validity>

## 2. Closest Prior Art Comparison
| Cite Key | Year | Source Scope | Topic/Tag | Core Method | Overlap with Proposed Idea | Concrete Difference |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `key2024word` | 2024 | `full-text` / `abstract-only` | ... | ... | ... | ... |

> **Schema Lock (Mandatory — Checked by `--verify-report`):** Keep **exact 7 columns** above. **DO NOT** add extra benchmark or metrics columns to this table, and **DO NOT** spam `[NEEDS FULL-TEXT CHECK]` in table cells. Mention specific datasets or metrics **only in the prose `Landscape Synthesis` below** when explicitly verified in retrieved abstracts or `paper-research/<topic-slug>/fulltext/<cite_key>.md`.

## 3. Landscape Synthesis
- **Dominant Approaches:** Group retrieved papers into 2-4 methodological families, citing real keys (`\cite{...}` or `[Author, Year]`).
- **Evaluation Context (Verified Only):** Summarize datasets, baselines, or metrics explicitly stated in retrieved abstracts or `fulltext/<cite_key>.md` (omit unverified numbers rather than guessing).
- **Recurring Limitations in Prior Work:** List explicit failure modes, assumptions, or scalability limits across retrieved works.

## 4. Identified Research Gaps & Recommended Positioning
1. **Gap 1 — <Title>:** Evidence from retrieved papers + how the user's idea addresses it.
2. **Gap 2 — <Title>:** ...
3. **Suggested Pivot / Sharpening:** Concrete ways to make the contribution sharper, fairer to compare, or easier to evaluate.

## 5. Verification & Evidence Caveats
- Note any API errors, limited coverage (e.g., paywalled venues or `abstract-only` inspection), and items requiring full-text PDF verification before submission.

## 6. Reference List (IEEE Style)
- List each cited paper using real metadata synchronized with `paper-research/<topic-slug>/exports/references.bib`:
  `[cite_key] Authors, "Title," Venue, vol. X, no. Y, pp. Z, Month Year.` (omit missing fields cleanly).
```

---

## 2. Standard Academic Paper Structure (Markdown / LaTeX)

Adapt section titles to the target venue (e.g., NeurIPS/ICML/ACL/IEEE/ACM/Elsevier).

### 2.1 Abstract (150–250 words, single cohesive paragraph)
1. **Context & Problem:** 1–2 sentences framing the broader domain and concrete bottleneck.
2. **Gap in Existing Work:** 1 sentence identifying why current approaches fall short (no citations normally needed in abstracts, unless venue style allows).
3. **Proposed Method:** 1–2 sentences stating your core technical contribution clearly.
4. **Evaluation & Key Findings:** 1–2 sentences summarizing experimental setup and key quantitative/qualitative results. *(If experiments are not yet run, insert explicit `[RESULTS PENDING — HYPOTHESIS]` placeholder; NEVER invent numbers.)*
5. **Impact / Takeaway:** 1 sentence on significance or availability of code/artifacts.

### 2.2 Introduction (1–1.5 pages)
- **Motivation:** Why the problem matters right now (grounded in verified citations from `references.bib`).
- **Limitations of Prior Work:** Concrete failure modes of existing methods `\cite{...}`.
- **Key Insight / Research Question:** The central hypothesis or design principle of this paper.
- **Approach Overview:** High-level walk-through (often paired with Figure 1 overview diagram).
- **Summary of Contributions:** 3–4 crisp, falsifiable bullet points (methodological, theoretical/analytical, empirical, artifact).

### 2.3 Related Work (Organized Thematically, Never a Laundry List)
- Group into **2–4 thematic subsections** (e.g., *2.1 Retrieval-Augmented Scientific Discovery*, *2.2 Citation Verification & Grounded Generation*, *2.3 Structured Literature Synthesis*).
- Within each theme: synthesize trends -> highlight representative works with verified `\cite{...}` -> end each paragraph with an explicit **contrast sentence** ("Unlike `\cite{a,b}`, which rely on ..., our approach ...").
- Respect `Source Scope` from `<topic-slug>_matrix.md`: for `abstract-only` papers, discuss only topic, scope, and high-level approach — never extrapolate detailed experimental numbers, hyperparameters, or ablations not stated in the retrieved abstract.
- Never cite a paper solely for a claim unsupported by its retrieved abstract/full text.

### 2.4 Methodology / Proposed Approach
- **Problem Formulation:** Formal notation (inputs, outputs, objective function, constraints). Define every symbol on first use.
- **System / Algorithm Architecture:** Step-by-step decomposition into modular components.
- **Design Rationale:** Explain *why* each component is chosen over simpler baselines (links directly to ablation study).
- **Complexity / Cost Analysis:** Time, memory, token, or API cost profile.

### 2.5 Experimental Setup
- **Research Questions (RQ1, RQ2, ...):** Directly map experiments to claims in Introduction.
- **Datasets & Splits:** Exact dataset names, sizes, preprocessing, and license/provenance.
- **Baselines:** Fair, up-to-date baselines drawn from `<topic-slug>_matrix.md` (`\cite{...}`).
- **Evaluation Metrics:** Formal definition and justification (primary + secondary metrics).
- **Implementation Details:** Hyperparameters, hardware/environment, random seeds, statistical significance tests.

### 2.6 Results & Discussion
- **Main Results Table / Figure:** Compare proposed method vs. baselines; report mean ± std across seeds where applicable. *(Use `[TBD — RUN EXPERIMENT]` for unexecuted benchmarks; never fabricate metrics.)*
- **Ablation Study:** Quantify contribution of each proposed component.
- **Error / Failure Case Analysis:** Concrete qualitative examples where the method fails and why.
- **Broader Discussion:** Trade-offs (accuracy vs. latency/cost/interpretability).

### 2.7 Limitations, Ethical Considerations & Conclusion
- **Limitations:** Honest technical boundaries (scope, assumptions, failure regimes, compute/data constraints).
- **Broader Impact / Ethics:** Potential misuse, bias, licensing, or privacy considerations if applicable.
- **Conclusion:** Concise synthesis of what was demonstrated + 1–2 concrete future directions.

---

## 3. Pre-Submission & Anti-Hallucination Checklist

Run through every gate before declaring a draft ready:

### A. Citation & Grounding Integrity (Blocking Gate)
- [ ] Every `\cite{key}` / `\citep{key}` / `\citet{key}` / `[@key]` in the draft exists in `paper-research/<topic-slug>/exports/references.bib`.
- [ ] Ran `python <skill_dir>/scripts/build_bib.py --out-dir paper-research --topic "<topic-slug>" --verify-report paper-research/<topic-slug>/<topic-slug>_report.md` and confirmed **0 schema/citation errors** (exit code `0`).
- [ ] Ran `python <skill_dir>/scripts/build_bib.py --out-dir paper-research --topic "<topic-slug>" --verify-draft paper-research/<topic-slug>/drafts/<draft_file>` and confirmed **0 missing or retracted citations** (exit code `0`).
- [ ] Optionally ran `python <skill_dir>/scripts/build_bib.py --out-dir paper-research --topic "<topic-slug>" --check-links` to verify DOI/URL reachability.
- [ ] Zero fabricated paper titles, authors, years, venues, DOIs, or page numbers.
- [ ] Every quantitative result or benchmark number is either from the user's actual experiment logs or explicitly tagged `[RESULTS PENDING]` / `[HYPOTHESIS]`.
- [ ] Every paper in `paper-research/<topic-slug>/<topic-slug>_matrix.md` has an accurate `Source Scope` label (`full-text` only if Open Access full text / PDF was actually read; `abstract-only` otherwise).
- [ ] For every `abstract-only` paper cited, commentary stays strictly within topic, scope, and high-level approach — zero extrapolated experimental numbers or unverified implementation details.

### B. BibTeX & Formatting Hygiene
- [ ] `paper-research/<topic-slug>/exports/references.bib` has unique `cite_key`s and valid BibTeX syntax.
- [ ] Special LaTeX characters (`&`, `%`, `_`, `#`, `$`) are properly escaped in titles/venues/authors.
- [ ] Preprints that have published versions are upgraded/enriched with DOI and official venue where retrieved.
- [ ] Every paper listed in `paper-research/<topic-slug>/<topic-slug>_matrix.md`, reports, or drafts includes an IEEE-style reference line (`[STT/Key] Authors, "Title," Venue, ...`) containing **only** real metadata fields (missing vol/no/pp/month omitted) synchronized with `cite_key` in `exports/references.bib`.
- [ ] Consistent citation format throughout (either LaTeX `\cite{...}` or Markdown `[@key]` / `[Author, Year]`, never mixed unintentionally).

### C. Scientific Rigor & Clarity
- [ ] Contributions stated in the Abstract and Introduction match the Method and Experiments 1-to-1.
- [ ] Every symbol in equations is defined before or immediately after first use.
- [ ] Related Work contrasts prior art against the proposed work rather than listing isolated summaries.
- [ ] Limitations section candidly states threats to validity and scope boundaries.

---

<a id="tiếng-việt"></a>

<details>
<summary><b>Tiếng Việt — Tóm tắt cấu trúc bài báo, mẫu báo cáo độ mới & checklist</b></summary>

### 1. Nguyên tắc sử dụng
- Nạp tài liệu này ở **Pha 3 (Đánh giá độ mới)** và **Pha 4 (Soạn thảo bài báo)**; mọi trích dẫn và số liệu đều phải bám chặt `paper-research/<topic-slug>/exports/references.bib`.
- **Chống đẻ file thừa:** Luôn cập nhật/ghi đè trực tiếp `paper-research/<topic-slug>/<topic-slug>_report.md` (không tạo `novelty_v2.md`, `gap_analysis.md`…); chỉ tạo file trong `paper-research/<topic-slug>/drafts/` khi người dùng yêu cầu viết nháp.
- **Chính sách ngôn ngữ:** Tự bám ngôn ngữ chính của prompt (`vi` / `en`), giữ nguyên tiêu đề paper gốc, tác giả, venue, `cite_key`, `source_scope` và thuật ngữ chuyên ngành; không dịch metadata trong `exports/references.bib` / `exports/papers.ris`.
- **Chuẩn trích dẫn IEEE:** Luôn kèm 1 dòng `[STT/cite_key] Tác giả, "Tên bài báo," Tên nguồn, vol. X, no. Y, pp. trang, Tháng Năm.` chỉ điền trường có thật, bỏ qua trường thiếu.

### 2. Khung `paper-research/<topic-slug>/<topic-slug>_report.md`
1. **Kết luận độ mới (Executive Novelty Verdict):** Mức độ trùng lặp (`High` / `Moderate` / `Low` / `Inconclusive`), điểm khác biệt cốt lõi và rủi ro chính.
2. **Bảng so sánh các bài gần nhất (Closest Prior Art Comparison):** Cố định đúng **7 cột** (bị kiểm tra cơ học bởi `--verify-report`): `| Cite Key | Year | Source Scope | Topic/Tag | Core Method | Overlap with Proposed Idea | Concrete Difference |` (hoặc nhãn tiếng Việt tương ứng đúng 7 cột). **Tuyệt đối không** thêm cột bổ sung ngoài 7 cột này và không rải `[NEEDS FULL-TEXT CHECK]` trong ô bảng; chỉ nêu số liệu trong phần tổng quan khi đã xác minh từ `fulltext/<cite_key>.md` hoặc abstract.
3. **Tổng quan bối cảnh (Landscape Synthesis):** Nhóm phương pháp chủ đạo, bối cảnh đánh giá đã xác minh và hạn chế lặp lại.
4. **Khoảng trống nghiên cứu & đề xuất định vị (Research Gaps):** 2–4 hướng cải tiến cụ thể gắn với bằng chứng thực tế.
5. **Lưu ý kiểm chứng & Danh mục tham khảo chuẩn IEEE.**

### 3. Checklist rà soát bắt buộc trước khi nộp
- Mọi khóa trích dẫn đều tồn tại trong `paper-research/<topic-slug>/exports/references.bib` (kiểm tra cơ học `--verify-report` / `--verify-draft` đạt `PASS`).
- Không bịa tiêu đề, tác giả, năm, DOI, `vol./no./pp.` hay số liệu thực nghiệm (phần chưa có gắn `[HYPOTHESIS]` / `[RESULTS PENDING]` / `[NEEDS FULL-TEXT CHECK]`).
- Không suy diễn số liệu chi tiết từ các bài đang ở trạng thái `abstract-only`.
- Phần `Related Work` tổng hợp theo chủ đề và đối chiếu rõ với đề xuất của bài báo thay vì liệt kê rời rạc.

</details>
