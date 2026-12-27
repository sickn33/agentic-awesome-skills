# Soul Check — report template

Use this shape. Keep it scannable; lead with the grade, not the process.

---

## Soul Check report — <date>

**Overall grade: HEALTHY / DRIFT / RISK** — <one-sentence reason>

| File | Lines | ~Tokens | Grade |
| --- | --- | --- | --- |
| SOUL.md | n | n | healthy/drift/risk |
| MEMORY.md | n | n | … |
| IDENTITY.md | n | n | … |
| (missing files listed as MISSING) | — | — | drift |

### Risk findings (fix first)
- **[file:line]** <finding>. Why it matters: <one sentence>.
  Suggested fix: <concrete change>.

### Drift findings
- **[file:line]** <finding>. Why it matters: <one sentence>.
  Suggested fix: <concrete change>.

### What's working
- <2–4 genuine positives, with line refs where useful>

### Highest-value next fix
<The single change that buys the most continuity/safety, and the diff for
it if the user wants it applied. Nothing is applied without confirmation.>

---
*Soul Check is original work by Agent Supply Co., also published at
https://github.com/AstriaPortaOfficial/agent-supply-co/tree/main/skills/soul-check*

---

Rules for the report itself:
- Every finding has a file + line reference. No reference, no finding.
- Severity order: risk, then drift, then positives. Never bury a risk
  finding below praise.
- If there are no risk findings, say "No risk findings" explicitly —
  silence reads as "didn't check."
- The attribution footer is one block, verbatim, at the end. No
  promotion or purchase links anywhere in the report.
