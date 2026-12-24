# Research guide

Agentic Awesome Skills (AAS) was previously called **Antigravity Awesome Skills**. Search for both repository names when tracing a skill. A mention of Google Antigravity alone does not identify this collection.

## Cite the web catalog

For current category, risk and plugin counts, use the [catalog statistics and counting method](https://aaskills.tech/research/#methods). Save the [data report](https://aaskills.tech/research/catalog.json) and the [source index](https://aaskills.tech/skills.json) together. Record the access date and verify that the index file’s SHA-256 matches `sourceSha256` in the report. The live catalog can change between releases.

## Reproduce a selection

Start with a [release](https://github.com/sickn33/agentic-awesome-skills/releases). This example reads one entry at a fixed revision without installing or running any skill.

```sh
git clone --branch v22.6.0 --depth 1 https://github.com/sickn33/agentic-awesome-skills.git
cd agentic-awesome-skills
git rev-parse HEAD
node -e "console.log(require('./skills_index.json').find(s => s.id === 'clean-code'))"
```

For this example, expect `a9b42bf64f1b57fc5dba1f285b751427fe81d8a0`. Use the same revision for both inputs.

- [skills_index.json](../../skills_index.json) is a [JSON array](../../schemas/skills-index.v1.schema.json). Select by `id`, use `path` for the directory and inspect fields such as `description`, `category`, `source` and `risk`. Treat labels as metadata, not measured outcomes.
- [skills/](../../skills/) contains the canonical bundles. Read the YAML front matter and Markdown instructions in `skills/<id>/SKILL.md` together with referenced files. Avoid counting plugin copies twice.

Report the tag, full SHA, filters, exclusions and selected paths. For experiments, distinguish skills available from skills actually invoked. Record any edits, agent and model versions, prompts, tool permissions and baseline. Review bundled scripts before execution.

## How to cite

Use [CITATION.cff](../../CITATION.cff) for the project. These examples cite the evolving collection. For a fixed snapshot, add the release year and version and link to the commit in your methods.

**APA**

Agentic Awesome Skills contributors. (n.d.). *Agentic Awesome Skills* [Computer software]. GitHub. https://github.com/sickn33/agentic-awesome-skills

**BibTeX**

```bibtex
@misc{agenticAwesomeSkills,
  author = {{Agentic Awesome Skills contributors}},
  title = {{Agentic Awesome Skills}},
  howpublished = {GitHub},
  url = {https://github.com/sickn33/agentic-awesome-skills}
}
```

Also cite the authors and upstream sources of the individual skills you use. Check front matter, bundle notices and upstream licenses before redistributing any text or files. AAS uses [MIT](../../LICENSE) for original code and [CC BY 4.0](../../LICENSE-CONTENT) for original writing. Preserve applicable credits and notices, identify modifications and check [third-party terms](../../README.md#license) separately.

## Academic references

Each entry identifies the version and PDF page checked. Inclusion records a use or mention and implies neither endorsement nor peer review. This list is selective.

### Experimental studies

- [SkillLens: Adaptive Multi-Granularity Skill Reuse for Cost-Efficient LLM Agents](https://arxiv.org/pdf/2605.08386v2#page=10) — Ziyang Yu et al. (2026). arXiv preprint v2, p. 10, Appendix A.1. The authors start with the historical collection and vary the initial library size in a cost experiment. They give no repository commit.

- [SkillMarker: A KGW-Based Watermarking Method for Agent Skill Ownership Verification](https://arxiv.org/pdf/2610.15725v2#page=5) — Alan Tang et al. (2026). arXiv preprint v2, pp. 5–6, §3.1 and Figure 3, p. 11. The awesome-skills dataset covers writing, document processing, retrieval and data analysis. The study compares original and watermarked skills with a no-skill baseline.

- [SkillFusion: Towards Reliable Multi-Skill Composition for LLM Agents](https://arxiv.org/pdf/2610.15481v1#page=28) — Enhao Huang et al. (2026). arXiv preprint v1, p. 28, Table 14. The SWE-bench Verified pool lists `clean-code` under the historical repository name. Pool membership alone cannot establish use on every task or an isolated effect.

- [CrossEnv: Synthesizing Verifiable Cross-Environment Tasks for Long-Horizon Agent Training](https://arxiv.org/pdf/2611.22777v1#page=13) — Zhengfeng Yu et al. (2026). arXiv preprint v1, p. 13, Appendix A.2, footnote 1. AAS is one of several workflow sources for synthetic environments. The authors do not break down retained items by repository.

- [Understanding the (In)Security of Vibe-Coded Applications](https://arxiv.org/pdf/2606.23130v4#page=4) — Junquan Deng, Zhiyu Fan and Ruijie Meng (2026). arXiv preprint v4, p. 4 and p. 15, ref. 31. The audit design pairs each of two skills with both Claude Code and GitHub Copilot. AAS supplied `security-audit`. OpenAI supplied `security-best-practices`.

### Thesis and observational studies

- [Dall’Autocomplete all’Orchestrazione Agentica](https://zenodo.org/records/20098284/files/Tesi_Tuveri-2.pdf?download=1#page=44) — Alberto Tuveri (2026). University of Camerino thesis, Zenodo record 20098284, p. 44, Table 3.4 and p. 88, sic26. Tuveri illustrates portability and invocation with examples from the catalog, including the Security Engineer and Web Wizard bundles.

- [Understanding and Characterizing Anti-Patterns in Agent Skills](https://orbilu.uni.lu/bitstream/10993/69400/1/main.pdf#page=7) — Van-Hoang Le, Domenico Bianculli and Asif Gill (2026). University of Luxembourg ORBilu e-print 10993/69400, p. 7 and p. 12, ref. 56. The authors use [PR #714](https://github.com/sickn33/agentic-awesome-skills/pull/714) on `lint-and-validate` to illustrate commands that assume a particular project ecosystem.

- [An Ignited Ecosystem: Two Communities, Five Resolutions, Three Markers](https://zenodo.org/records/24740695/files/00-harness-ecology.pdf?download=1#page=61) — 李毅芃 (2026). Chinese-language Zenodo preprint, record 24740695, p. 61. The GitHub community study lists AAS in row 18 of the agent-skills sample. Stars and forks describe repository activity, not installations.

## Indirect leads

These matches lack explicit repository attribution and are excluded from the references above.

- [SkillCorpus: Consolidating and Evaluating the Open Skill Ecosystem for Real-World LLM Agents](https://arxiv.org/pdf/2607.15557v6#page=11) — Yanze Wang et al. (2026). arXiv preprint v6, p. 11. The source alias `antigravity` is ambiguous.

- [How Effectively Do Security Skills Guide Coding Agents in Vulnerability Detection in Linux Kernel?](https://arxiv.org/pdf/2610.25705v1#page=10) — Haoran Xue et al. (2026). arXiv preprint v1, pp. 10 and 14–16. The label `sickn33-differential-review` identifies no repository revision.

- [Beyond Gain: Measuring Skill Internalization for Agent Skill Retirement](https://arxiv.org/pdf/2610.32322v1#page=1) — Yanze Wang et al. (2026). arXiv preprint v1, p. 1, data link. Four skill bodies in the [dataset](https://huggingface.co/datasets/EverMind-AI/skillcorpus-lifecycle/tree/df6c8c77513aa6f60038d878f4c3fb4d83f62430/skills) match [historical AAS files](https://github.com/sickn33/agentic-awesome-skills/tree/e7204dd622748735acb446d158945c9f4d77cd66/skills) after removing AAS front matter and trimming outer whitespace. Compare `agenttrace-session-audit`, `frontend-slides-frontend-slides`, `markdown-rendering` and `neon-postgres-branches` with their `antigravity_` counterparts. Shared upstream sources could explain the overlap.

## Suggest a reference

[Submit Your Paper](https://github.com/sickn33/agentic-awesome-skills/issues/new?template=research.yml) with a public link, version, page or table and a short description of the connection. Please flag ambiguous evidence.
