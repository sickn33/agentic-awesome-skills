<p align="right"><a href="#english-benchmark">English</a> | <a href="#tiếng-việt">Tiếng Việt</a></p>

<a id="english-benchmark"></a>

# Benchmark Insights: Distilling 55+ Open-Source Academic Research & Agent Repositories

> **Purpose:** Architectural foundation for the `paper-research` Antigravity Agent Skill. This document synthesizes best practices and recurring failure modes observed across **55+ open-source repositories, MCP servers, BibTeX/citation tools, and `SKILL.md` suites** for scientific literature discovery, bibliography management, and academic writing.

---

## 1. Landscape Survey (55+ Reference Repositories by Category)

### Category A: Literature Search, Agentic RAG & Automated Survey Systems (15)
| # | Repository / Tool | Core Focus & Notable Design Patterns |
| :- | :--- | :--- |
| 1 | `Future-House/paper-qa` (PaperQA2) | Agentic scientific RAG; explicit evidence gathering, quote extraction, contradiction checking, citation-grounded synthesis. |
| 2 | `AkariAsai/OpenScholar` | Scientific RALM with two-stage retrieval + self-feedback verification loop for factual citation attribution. |
| 3 | `LitLLM/LitLLM` (`shubhamagarwal92/LitLLM`) | Hybrid retrieval + attribution re-ranking + plan-based Related Work generation to curb hallucinated citations. |
| 4 | `assafelovic/gpt-researcher` | Planner-executor decomposition splitting broad prompts into parallel sub-queries before synthesis. |
| 5 | `stanford-oval/storm` (STORM / Co-STORM) | Multi-perspective question generation before outlining; avoids shallow single-query literature summaries. |
| 6 | `AutoSurveys/AutoSurvey` | Outline-first survey generation with section-level reference mapping across large paper corpora. |
| 7 | `IAAR-Shanghai/SurveyX` | Topic expansion + dual-layer relevance filtering + structured LaTeX compilation pipeline. |
| 8 | `Lianggs8/auto-survey-agent` | Funnel workflow (`scoping -> selection -> deep analysis -> reporting`) driven by explicit markdown protocol rules. |
| 9 | `asreview/asreview` (ASReview LAB) | Scientifically validated systematic screening (PRISMA-aligned) prioritizing high-relevance abstracts first. |
| 10 | `O0000-code/paper-search-pro` | Multi-source query expansion (OpenAlex, Semantic Scholar, Crossref, arXiv) with structured markdown review output. |
| 11 | `J535D165/pyalex` | Clean OpenAlex query ergonomics including `select` projection and `abstract_inverted_index` handling. |
| 12 | `sckott/habanero` | Crossref REST client highlighting polite-pool `User-Agent` / `mailto` etiquette and metadata normalization. |
| 13 | `lukasschwab/arxiv.py` | Official arXiv Atom XML API patterns, polite request pacing, and version-stripped arXiv identifiers. |
| 14 | `danielnsilva/semanticscholar` | Citation-graph traversal patterns and rate-limit backoff handling for scholarly APIs. |
| 15 | `0x11c11e/awesome-ai-research-tools` & `THU-KEG/Awesome-AI-for-Research` | Meta-catalogs revealing convergence toward modular toolchains over monolithic research apps. |

### Category B: Autonomous Scientific Research & Idea-Generation Agents (10)
| # | Repository / Tool | Core Focus & Notable Design Patterns |
| :- | :--- | :--- |
| 16 | `SakanaAI/AI-Scientist` (v1 & v2) | End-to-end idea novelty check against real literature before committing to experiments and manuscript drafting. |
| 17 | `SamuelSchmidgall/AgentLaboratory` | Clean 3-phase separation: Literature Review -> Experimentation -> Report Writing with explicit phase artifacts. |
| 18 | `jinheonb/ResearchAgent` | Iterative research-idea refinement grounded in literature graphs + multi-criteria novelty/feasibility critique. |
| 19 | `zhu-minjun/Researcher` (CycleResearcher) | Iterative draft-critique-revise loop (`CycleResearcher` / `CycleReviewer`) improving scientific rigor. |
| 20 | `lamm-mit/SciAgentsDiscovery` | Interdisciplinary gap discovery via structured knowledge representations rather than ad-hoc prompting. |
| 21 | `ulab-uiuc/research-town` | Structured separation between paper data layer and researcher reasoning layer. |
| 22 | `aiming-lab/AutoResearchClaw` | Multi-source literature grounding (OpenAlex/Semantic Scholar/arXiv) prior to LaTeX manuscript generation. |
| 23 | `PrathamLearnsToCode/paper2code` | Citation-anchored skill workflow bridging arXiv papers and local project workspace artifacts. |
| 24 | `scicode-bench/SciCode` | Highlights need for deterministic, verifiable sub-steps rather than unconstrained end-to-end generation. |
| 25 | `Harsh9005/awesome-scientific-ai-tools` & `handsome-rich/Awesome-Auto-Research-Tools` | Tracks the shift from fragile web scrapers to standardized MCP tools and lightweight CLI skills. |

### Category C: Academic Model Context Protocol (MCP) Servers (8)
| # | Repository / Tool | Core Focus & Notable Design Patterns |
| :- | :--- | :--- |
| 26 | `openags/paper-search-mcp` | Unified multi-source academic search with cross-source deduplication layer. |
| 27 | `blazickjp/arxiv-mcp-server` | Local storage of retrieved paper metadata to avoid redundant API calls and preserve workspace state. |
| 28 | `xingyulu23/Academix` | Multi-source aggregation (OpenAlex, arXiv, Crossref, DBLP, S2) with smart DOI/arXiv ID resolution and BibTeX export. |
| 29 | `JackKuo666/Crossref-MCP-Server` | Direct DOI/metadata querying against Crossref without requiring paid keys. |
| 30 | `Xceron/bibtex-mcp` | Dedicated `.bib` generation from structured metadata (`@article`, `@inproceedings`, `@misc`). |
| 31 | `AiAgentKarl/crossref-academic-mcp-server` | Combines Crossref + OpenAlex cleanly without forcing paid credentials. |
| 32 | `openalex-research-mcp` | Demonstrates `per-page` & field projection on OpenAlex's 240M+ scholarly works catalog. |
| 33 | `danielostrow/zotero-mcp-server` | Bridges local persistent reference storage with LLM drafting so citations always resolve to real saved items. |

### Category D: BibTeX Managers, Cleaners & Citation Verification Tools (16)
| # | Repository / Tool | Core Focus & Notable Design Patterns |
| :- | :--- | :--- |
| 34 | `markrussinovich/refchecker` | Multi-database reference auditing (OpenAlex, Crossref, S2, DBLP) catching subtle LLM-fabricated citations. |
| 35 | `stvsun/bibtex-verifier` | Composite verification scoring (DOI, title, author overlap, year) classifying `VERIFIED` vs `LIKELY_HALLUCINATED`. |
| 36 | `Linwei94/bib-checker` | Field-by-field diffing to detect subtle AI mutations in titles, years, or venues. |
| 37 | `amos689/paper-preflight` | Pre-submission deterministic check ensuring every `\cite{...}` resolves cleanly before compilation. |
| 38 | `vishakhpk/verify_citations` | Lightweight CI-friendly citation validation script for LaTeX workflows. |
| 39 | `FlamingTempura/bibtex-tidy` | Canonical `.bib` formatting, deterministic key/field ordering, duplicate detection, and clean escaping. |
| 40 | `yuchenlin/rebiber` | Upgrades informal arXiv preprints to published peer-reviewed metadata while **preserving existing cite keys**. |
| 41 | `google-research/arxiv-latex-cleaner` | Clean, minimal standard-library-friendly Python CLI hygiene for LaTeX publishing workflows. |
| 42 | `bibcure/bibcure` & `bibcure/doi2bib` | Automated DOI normalization and canonical BibTeX lookup workflows. |
| 43 | `timothygebhard/doi2bibtex` | Strict, clean single-purpose CLI transforming verified DOIs into valid BibTeX entries. |
| 44 | `sciunto-org/python-bibtexparser` | Fault-tolerant `.bib` parsing principles (brace-depth tracking, preserving raw entries during incremental edits). |
| 45 | `JabRef/jabref` | Mature deduplication heuristics (DOI exact match + normalized title similarity + metadata merge). |
| 46 | `papis/papis` | Git-friendly, plain-text workspace-local bibliography storage rather than opaque binary databases. |
| 47 | `mrossinek/cobib` | Minimalist CLI bibliography management separating raw metadata from user notes. |
| 48 | `retorquere/zotero-better-bibtex` | Gold-standard deterministic citation key generation (`author + year + titleword`) and safe LaTeX character escaping. |
| 49 | `pcubillos/bibmanager`, `perrette/papers`, `delip/clibib`, `MicheleCotrufo/pdf2bib` | Incremental `.bib` merging without overwriting earlier curated entries or breaking LaTeX cite keys. |

### Category E: Academic Agent Skills (`SKILL.md`) Suites (6+)
| # | Repository / Tool | Core Focus & Notable Design Patterns |
| :- | :--- | :--- |
| 50 | `K-Dense-AI/scientific-agent-skills` (formerly `claude-scientific-skills`) | Progressive disclosure: concise `SKILL.md` frontmatter + offloaded `references/` & executable `scripts/`. |
| 51 | `K-Dense-AI/claude-scientific-writer` | Evidence-provenance locking, reporting-guideline checklists, and manuscript consistency rules. |
| 52 | `Imbad0202/academic-research-skills` | Phased lifecycle (`Research -> Write -> Review -> Revise`), human-in-the-loop checkpoints, blocking integrity checklists. |
| 53 | `lingzhi227/agent-research-skills` | Portable skill directory structure (`SKILL.md`, `scripts/`, `references/`) installable via symlink/junction. |
| 54 | `WenyuChiou/academic-writing-skills` | Evidence-locked writing separating confirmed claims, cited mechanisms, and unverified hypotheses + mechanical `audit_citations.py`. |
| 55 | `borghei/agent-research-skills` | Systematic multi-database query formulation + structured theme-evidence matrix mapping research gaps. |

---

## 2. Best Practices Adopted in `paper-research`

1. **Progressive Disclosure in `SKILL.md`:**
   - Keep `SKILL.md` tight and action-oriented (valid Antigravity YAML frontmatter + 4-phase runbook + immutable rules).
   - Offload bulky reference material (`benchmark_insights.md`, `paper_outline.md`) into `references/` so the agent reads them only on demand, preserving context window budget.
2. **Strict Separation of Deterministic Scripts vs. Agent Reasoning:**
   - **Python scripts handle:** HTTP querying, retry/backoff, Atom XML parsing, OpenAlex `abstract_inverted_index` reconstruction, Crossref JATS XML stripping, DOI/title deduplication, deterministic `cite_key` generation, LaTeX special-character escaping, non-destructive incremental merging, and mechanical `\cite{...}` auditing.
   - **Agent handles:** research-idea decomposition into multi-angle queries, relevance screening, novelty & gap synthesis, populating analytical columns in `literature_matrix.md`, and scholarly prose drafting.
3. **Token-Budgeted Compact Output:**
   - Never dump raw API responses (OpenAlex/Crossref records easily exceed 10–30 KB per paper) into stdout or agent context.
   - Project only essential fields (`title`, `authors`, `year`, `venue`, `doi`, `arxiv_id`, `url`, truncated `abstract`, `citation_count`, `source`, `entry_type`) into a clean JSON file under `paper-research/.cache/` (with same-day query caching) and print only a compact summary table to stdout.
4. **Two-Layer Anti-Hallucination Guardrail:**
   - *Policy layer (`SKILL.md`):* Every citation must exist in `paper-research/references.bib` built from real retrieved metadata; zero fabrication when APIs fail or return empty; explicit `Source Scope` (`full-text` vs `abstract-only`) and `[HYPOTHESIS]` / `[NEEDS VERIFICATION]` tagging.
   - *Mechanical layer (`scripts/build_bib.py --verify-draft` & `--check-links`):* Deterministic verification checking every `\cite{...}` / `[@key]` against `paper-research/references.bib` and probing DOI/URL reachability.
5. **Non-Destructive Incremental Updates:**
   - Re-running `build_bib.py` across iterative search rounds preserves existing BibTeX entries and their previously assigned `cite_key`s (avoiding broken `\cite{...}` references in in-progress drafts).
   - Updating `literature_matrix.md` preserves existing user/agent analytical annotations (`Method/Contribution`, `Limitations`, `Relevance/Novelty Notes`) while adding new papers cleanly.
6. **Zero-Dependency Portability (Python Standard Library Only):**
   - Avoids `pip`/venv friction, C-extension build failures on newer Python versions (e.g., Python 3.13–3.15), and broken transitive dependencies. Works out-of-the-box on Windows, macOS, and Linux with Python 3.10+.

---

## 3. Common Pitfalls Eliminated

| Common Pitfall Observed in Other Repos | How `paper-research` Eliminates It |
| :--- | :--- |
| **Context Window Explosion:** Dumping full OpenAlex/Crossref JSON or full PDF texts into chat stdout. | Uses OpenAlex `select=` projection, configurable `--abstract-chars` truncation (default 600), file-based JSON storage, and terse stdout summaries. |
| **Mandatory Paid Keys or Hardcoded Paths:** Failing immediately without `SEMANTIC_SCHOLAR_API_KEY`, `OPENAI_API_KEY`, or hardcoded `/Users/...` paths. | Queries **arXiv, OpenAlex, and Crossref** keyless by default; optionally reads `OPENALEX_API_KEY` and `PAPER_RESEARCH_EMAIL` from env vars; uses strictly relative/CLI paths. |
| **Silent Fabrication on Network/Rate-Limit Failures:** Agent inventing plausible titles/DOIs when a search returns 0 results or HTTP 429. | Emits explicit per-source `source_status` (`ok`, `empty`, `error` with HTTP code/reason) and mandates transparent reporting + zero fabrication in `SKILL.md`. |
| **Destructive Overwrites:** Re-running search overwrites `references.bib` or wipes manually edited rows in `literature_matrix.md`. | `build_bib.py` parses existing `references.bib` and `literature_matrix.md`, preserves existing keys and analytical notes, and merges/enriches incrementally. |
| **Broken LaTeX Compilation:** Unescaped `&`, `%`, `_`, `#`, `$` in titles/venues or duplicate BibTeX keys across sources (arXiv preprint vs. published DOI). | Canonical DOI + normalized-title deduplication, arXiv-to-published metadata enrichment, deterministic collision-free `cite_key`s, and safe LaTeX escaping. |
| **Untestable Network-Coupled Code:** Scripts that can only be tested against live internet APIs and break silently when APIs shift. | Pure parser/deduper/BibTeX/matrix functions decoupled from HTTP I/O, backed by 100% offline deterministic `unittest` suites with realistic XML/JSON fixtures. |

---

## 4. Design Mapping Summary

- **`SKILL.md`** <- Antigravity progressive disclosure + `Imbad0202`/`WenyuChiou`/`K-Dense-AI` phased & evidence-locked workflow.
- **`scripts/search_papers.py`** <- `pyalex`/`habanero`/`arxiv.py`/`openags/paper-search-mcp` multi-source resilience with zero external deps.
- **`scripts/build_bib.py`** <- `zotero-better-bibtex`/`rebiber`/`bibtex-tidy`/`amos689/paper-preflight` dedupe, key stability, escaping, incremental merge, and `--verify-draft` gate.
- **`references/paper_outline.md`** <- `LitLLM`/`AutoSurvey`/`K-Dense-AI/claude-scientific-writer` structured paper drafting and pre-submission integrity checklist.

---

<a id="tiếng-việt"></a>

<details>
<summary><b>Tiếng Việt — Tóm tắt tinh hoa từ 55+ repo mã nguồn mở</b></summary>

Tài liệu này tổng hợp thiết kế từ **55+ repository mã nguồn mở** thuộc 5 nhóm: (A) Tìm kiếm & RAG học thuật (`PaperQA2`, `OpenScholar`, `LitLLM`, `STORM`, `AutoSurvey`, `ASReview`…), (B) Autonomous Research Agents (`AI-Scientist`, `AgentLaboratory`, `ResearchAgent`, `CycleResearcher`…), (C) Academic MCP Servers (`paper-search-mcp`, `arxiv-mcp-server`, `Academix`, `zotero-mcp-server`…), (D) Công cụ BibTeX & kiểm chứng trích dẫn (`refchecker`, `bibtex-verifier`, `paper-preflight`, `bibtex-tidy`, `rebiber`, `zotero-better-bibtex`…) và (E) Bộ Agent Skills (`K-Dense-AI/scientific-agent-skills`, `Imbad0202/academic-research-skills`, `WenyuChiou/academic-writing-skills`…).

### 6 tinh hoa áp dụng trực tiếp vào `paper-research`
1. **Progressive Disclosure:** Giữ `SKILL.md` siêu gọn (72 dòng), tách tài liệu dày vào `references/` để chỉ nạp khi cần.
2. **Tách biệt script xác định & suy luận agent:** Script Python lo 100% API, parse XML/JSON/HTML5, dedupe, escape LaTeX, gộp cộng dồn và kiểm chứng trích dẫn; Agent lo suy luận độ mới và viết học thuật.
3. **Tối ưu context window:** Stdout chỉ in 1 dòng/bài (giảm >90% token), full abstract lưu trong `.cache/`, cache cùng ngày tránh rate-limit.
4. **Chống hallucination 2 tầng:** Quy tắc `Source Scope` (`full-text` vs `abstract-only`) kết hợp kiểm chứng cơ học (`--verify-draft`, `--check-links`).
5. **Cập nhật cộng dồn không phá hủy:** Bảo toàn `cite_key` cũ, tự nâng cấp preprint lên bản xuất bản, không xóa ghi chú tay trong `literature_matrix.md`.
6. **100% Python stdlib:** Không phụ thuộc thư viện ngoài, chạy ổn định trên Windows/macOS/Linux kèm bộ test offline hoàn chỉnh.

</details>
