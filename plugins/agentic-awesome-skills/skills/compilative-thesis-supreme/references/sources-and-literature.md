# Sources, corpus, and literature

## 1. Search and corpus building

Use real search tools, library databases, archives, and the user's own files. Never produce a source from memory: a reference that "sounds right" is the most common way fabricated citations enter a thesis.

- Start from the research question and each core construct. Search each construct, its synonyms/disciplinary equivalents, and key pairings.
- Prefer scholarly indexes (Google Scholar, Scopus, Web of Science, PubMed, JSTOR, PhilPapers, HeinOnline, SSRN, university library discovery tools) and official primary archives (legislation, institutional reports, court rulings, annual filings) over general web articles.
- **Snowballing:** trace reference lists of foundational works backwards and "cited by" trails forwards.
- Look for recent systematic/scoping reviews, handbooks, or state-of-the-art essays first: they map the main schools of thought and terminology.
- Record the search log (databases, query strings, dates, screening counts) in `sources/matrix.md` and `study/framework.md`. Even in a narrative compilative thesis, a transparent search trail protects against charges of cherry-picking.

**Map four kinds of sources deliberately:**

| Kind | Used for | Typical chapter |
|---|---|---|
| **Primary texts / corpus** | Laws, policies, historical documents, literary works, company filings, interview transcripts | Analysis / Case study / Core synthesis |
| **Theoretical / conceptual** | Definitions, analytical frameworks, competing schools of thought | Theoretical framework |
| **Empirical / secondary studies** | Existing qualitative or quantitative findings across contexts and periods | Thematic synthesis, Discussion |
| **Methodological** | Justification for review method, case selection, qualitative coding, discourse analysis | Methodology / Framework |

---

## 2. Full text or nothing

**Always attempt to obtain the full text.** Do not build a compilative thesis on abstracts or secondary summaries. Try, in order: publisher via university access, open-access repository/preprint, library document delivery, asking the supervisor.

- If the full text cannot be obtained, mark the source `abstract only` in `sources/matrix.md` and restrict its use strictly to what the abstract states.
- A recalled abstract or a title alone is a **retrieval lead**, not a source. Keep it out of the manuscript until verified.
- Check publication status: peer-reviewed article, monograph, edited chapter, working paper, grey literature, or institutional report—and check for retractions, later editions, or amended statutes.

---

## 3. The literature / corpus matrix

Build `sources/matrix.md` as a structured table. It replaces an annotated bibliography:

| Pub ID | Study ID | Sample / Cohort ID | Author / Institution, year | Type | Context / Corpus / Method | Core argument or finding | Analytical axis (A1–An) | Relevance to thesis | Full text |
|---|---|---|---|---|---|---|---|---|---|
| P01 | S01 | C01 | *(distinguish multi-study papers, conference-to-journal extensions, and overlapping cohorts)* | primary / theoretical / empirical / methodological | | | | section → claim | yes / abstract only |

Use one row per publication–study–sample relationship. Reuse an ID only for the same entity. Record known or suspected cohort overlap, including partial overlap, in the Method column. A shared cohort can contribute to multiple studies without providing independent replication.

Include a short **Search & Screening Log** at the top of `sources/matrix.md` recording databases, query strings, date run, and inclusion/exclusion decisions.

---

## 4. The source hierarchy

Classify every source for each planned section. This is the **reading plan** for drafting:

| Source | Section | Priority | Reading scope |
|---|---|---|---|
| | | Primary / Supporting | Full / chapters or pages X–Y |

- **Primary** sources carry the section's core argument and must be read in full before writing.
- **Supporting** sources supply context, corroboration, or contrast and are read within the stated scope.

---

## 5. Reading notes

Keep one file per source in `sources/notes/`. Write notes while reading, never from memory:

```markdown
# <key> — <Author (year)>, <short title>

Read: <date> · Scope: <full / pages> · File: sources/pdf/<name>

## Central thesis / claim in one sentence
## Conceptual definitions and theoretical lens
## Corpus / cases / method (if empirical or archival)
## Key arguments, evidence, or findings (with exact page numbers)
## Limitations or blind spots (stated by author vs observed by me)
## Rival positions engaged or ignored
## Verbatim quotes worth keeping ("…", p. N)
## Use in the thesis (section → analytical axis → claim it supports)
```

Rules:
- Separate what the source **says** from what **you infer or critique**.
- Record exact page numbers (or section/clause/timestamp) for every quote and every secondary figure.
- Explicitly note **disagreements between sources**—debates and tensions are the spine of a compilative thesis.

---

## 6. From matrix to thematic debates and critical gap

Before leaving Phase 2, write a concise synthesis brief:

1. The core themes, debates, or schools of thought that organize the field, usually 3–5. For an approved author-focused structure, record the analytical relationships that organize the reconstruction. For scoping, list the dimensions used to map the corpus.
2. For each: where sources converge, where they clash, and *why* (different definitions, historical periods, jurisdictions, methods, or normative assumptions).
3. The **critical gap or unresolved tension** in one or two sentences.
4. How the thesis's analytical framework (`study/framework.md`) addresses that tension.

---

## 7. Checkpoint & drafting rules

Present `sources/matrix.md`, the hierarchy, and the gap to the student before moving to Phase 3.

While drafting:
- Re-read notes/sources before each subsection; never rely on memory across sessions.
- Cite the source actually read. If you encounter Author A only inside Author B's book, either obtain Author A's original text or cite it transparently as a secondary citation (`Author A, year, as cited in Author B, year, p. N`).
- Each citation supports a specific claim. Split sentences when different clauses rely on different sources.
- Every in-text citation appears in the bibliography and vice versa.
