# Analysis and results

For new analyses, use reproducible scripts or saved statistical software syntax. Keep raw files intact and save the outputs under `analysis/output/` when working in a project. When drafting from existing results, a traceable statistical software export (such as SPSS) may supply verified values. Record the original output and exact location, and disclose any missing syntax or settings if reproducibility is relevant.

If the analysis code was written on simulated data before collection (see `preregistration.md`), run that code. Do not rewrite it after seeing the data.

## 1. Order of work

1. Data quality audit (section 2)
2. Cleaning and variable construction, exactly as the protocol states
3. Participant flow (section 3)
4. Sample description and baseline balance
5. Measurement checks: reliability, manipulation check
6. Assumption checks (section 4)
7. Confirmatory analyses, as planned (section 5)
8. Robustness checks (section 6)
9. Exploratory analyses, labelled (section 7)
10. Tables, figures, and the number log (sections 8–10)

Do steps 1–6 **without looking at outcomes by condition** where possible. Decisions about exclusions and index construction must not be informed by how they change the result.

## 2. Data quality audit

Before any analysis, write an audit script and save its report to `analysis/output/audit.md`. The audit describes; it does not silently drop anyone.

**Structure**

- Rows and columns match the instrument: every variable in the analysis plan is present, including the **assigned condition**.
- Previews, test responses, and pilot responses are identified and separated from the analytic frame.
- Duplicate respondent identifiers or duplicate submissions.
- Collection dates within the planned window; whether the instrument was edited during fielding (if so, partition responses by version).
- **Randomization coverage**: every condition appears with a count consistent with the intended allocation.
- Missing is not zero: a field that was never shown is different from a field left blank.

**Response quality** (report each as a count and a share)

- Completion: started, completed, broke off, and on which page.
- Completion time distribution; speeders by the pre-specified cutoff only.
- Attention and instructed-response checks: pass and fail counts.
- Straightlining on multi-item batteries (zero within-battery variance).
- Logically impossible or contradictory answer pairs; out-of-range values.
- Open-text answers: empty, nonsensical, or near-duplicate across respondents.
- Item non-response per variable.

**Sample integrity**

- Achieved sample against the target, overall and per condition.
- **Differential attrition**: break-off and exclusion rates by condition. A difference here threatens the causal reading even with perfect randomization.

**Rules**

- Apply only exclusion rules fixed in the protocol. A problem discovered now with no pre-specified rule becomes a documented deviation and a robustness check, not a silent exclusion.
- Never use the outcome to decide who is excluded.
- Keep a flag variable per rule in the clean dataset instead of deleting rows, so results with and without exclusions come from the same file.
- Do not send raw responses, IP addresses, or open-text answers to external services.

## 3. Participant flow

Report, as a flow diagram or table (CONSORT-style):

| Stage | Total | Condition A | Condition B |
|---|---|---|---|
| Started the questionnaire | | | |
| Excluded before assignment (reason) | | | |
| Randomly assigned | | | |
| Did not complete | | | |
| Excluded after assignment (per rule, with reason) | | | |
| Missing the primary outcome | | | |
| **Analyzed** | | | |

Every later N in the thesis must be reconcilable with this table.

Then describe the sample (demographics and relevant baseline variables) and give the **baseline balance table**: means and standard deviations, or proportions, by condition. Describe balance; do not run significance tests on it as a test of whether randomization "worked", unless the protocol asked for them.

## 4. Preliminary and assumption checks

- **Reliability** of each multi-item scale in this sample (alpha or omega), with the pre-specified consequence if it is low.
- **Manipulation check**: did the independent variable move, by how much.
- **Descriptives** of each outcome by condition: n, mean, standard deviation, distribution shape, floor and ceiling.
- **Assumptions of the planned model**, checked by plots first and tests second: distribution of residuals, equality of variances, linearity, independence, influential observations; expected cell counts for chi-square; sphericity for repeated measures.

If an assumption fails, use the fallback named in the protocol. If none was named, choose a standard alternative (Welch instead of Student, robust standard errors, a non-parametric or bootstrap test), log it in `study/deviations.md`, and report the planned test alongside.

## 5. Confirmatory analyses

Run each hypothesis test **exactly as written in the protocol**: same outcome, same model, same covariates, same sample, same α, same correction. Then apply the pre-specified decision rule and record the verdict: supported, not supported, or inconclusive.

- The primary analysis is on everyone assigned and analyzable (intention to treat).
- Apply the multiple-testing correction to the pre-specified family.
- For a non-significant primary result, report the confidence interval and, if planned, the equivalence test against the SESOI. Otherwise state the smallest effect the design could detect. Never "there is no effect".
- A result opposite to the prediction is reported as plainly as a supportive one.

**What not to do:** try several outcomes, covariate sets, or exclusion rules and report the one that works; add participants after looking; split the sample until something is significant; drop a condition or a measure from the report; turn an exploratory finding into a hypothesis after the fact. Each of these invalidates the p-value.

## 6. Robustness checks

Show that the conclusion does not hang on one defensible choice. Typical checks, ideally pre-specified:

- with and without excluded participants;
- with and without covariates;
- an alternative test or estimator (parametric and non-parametric);
- an alternative construction of the outcome (the index and its strongest item);
- with and without outliers under the stated rule.

Report all of them, in a table, whether or not they agree with the primary result. If the conclusion changes across checks, that is a finding and belongs in the Discussion.

## 7. Exploratory analyses

Anything not in the plan: moderators, subgroups, additional outcomes, alternative models suggested by the data. They are valuable and must be:

- in their own section, headed as exploratory;
- described with tentative language;
- reported in full, not only the interesting ones;
- interpreted as hypotheses for future research, since their error rates are uncontrolled.

## 8. Reporting statistics

Follow the department's or citation style's conventions. Apply the same decimal convention throughout the paragraph and its tables, including to p-values.

For every inferential test, report the test, statistic, degrees of freedom where applicable, exact p-value, and an effect estimate with its confidence interval where supported. A difference on the original outcome scale is an effect estimate. Include a standardized estimate when required, planned, or useful for comparison. Add appropriate descriptive statistics in the full results or a supporting table. In a short paragraph from a partial extract, report verified fields and list missing checks in the separate evidence notes.

| Analysis | Pattern |
|---|---|
| Descriptives | *M* = 3.42, *SD* = 0.81, *n* = 64 |
| t-test | *t*(125.3) = 2.41, *p* = .017, *d* = 0.43, 95% CI [0.08, 0.78] |
| ANOVA | *F*(2, 156) = 4.12, *p* = .018, η²p = .05 |
| Chi-square | χ²(1, *N* = 346) = 5.20, *p* = .023, φ = .12 |
| Correlation | *r*(118) = .31, *p* < .001, 95% CI [.14, .46] |
| Regression coefficient | *b* = 0.27, *SE* = 0.09, *t*(154) = 3.00, *p* = .003, 95% CI [0.09, 0.45] |
| Proportions | 55.2% vs 40.1%, difference = 15.1 points, 95% CI [4.6, 25.6] |
| Reliability | α = .84 (5 items) |

The values above only illustrate the format. Never reuse them.

Conventions:

- exact p-values to two or three decimals; `p < .001` below that; never `p = .000`, never "n.s." alone;
- no leading zero for quantities that cannot exceed 1 (p, r, α); a leading zero otherwise;
- two decimals for most statistics; the same precision for the same kind of quantity throughout;
- say whether tests are one- or two-sided and which correction was applied;
- name which standardized effect size was computed and how (for example, d with pooled SD);
- state the software and version, and the packages used for the main models.

## 9. Tables and figures

- Every numeric result that matters is in a table or figure; the text states the takeaway and points to it.
- One purpose per exhibit. Numbered in order, each cited in the text before it appears.
- Self-contained captions: what is shown, the sample, what error bars represent, the meaning of any symbol.
- Tables: variables in rows, groups or models in columns, n per column, units in headers, consistent decimals, no vertical rules in APA style.
- Figures: show the data and its uncertainty, not only means. For group comparisons, means with 95% confidence intervals and, where feasible, the distribution (points, violins, or box plots). Axes labelled with units, a scale that does not exaggerate, legible in greyscale.
- The primary result deserves a figure. A power or sensitivity curve belongs in Methods or an appendix.
- Generate tables and figures by script and save them to `analysis/output/` with stable names (`table2_primary.csv`, `fig1_means.png`). Do not retype numbers into the word processor when they can be exported.

## 10. The number log

Maintain `analysis/output/numbers.md`: one row for every value that will appear in the text.

| ID | Quantity | Value | Script or analysis procedure | Output file and locator |
|---|---|---|---|---|
| N_analyzed | Participants analyzed | | `02_clean.py` | `flow.csv`, analyzed sample row |
| H1_d | Effect size for H1 | | `04_confirmatory.py` | `table2_primary.csv`, H1 row |

Before drafting a result, confirm its outcome and role in the protocol, unit or scale, contrast or model, and exact table or output row. Verify the analysis population when it affects the interpretation. A verified extract is usable only for the fields it identifies. Preserve the protocol's endpoint hierarchy.

- Handwritten notes say “58 responses, p = .08,” with no output or test. Put those values and the request for the output row in the evidence notes. Omit the unverified sample size, result, and significance conclusion from the paragraph. Outside the paragraph, explain that the notes do not establish equivalence and that sample size alone does not determine statistical power.
- An extract shows a difference with an interval and p-value but no outcome label. Ask which outcome and comparison the row describes. If it is later identified as time on site, leave the primary conversion result open until its own row is available. If only the estimate was confirmed, verify its unit and the link to the interval and p-value before carrying those fields into Results.

Drafting the Results chapter means reading from this log. Phase 7 traces the finished text back against it (see `review-and-delivery.md`).
Use the logged locations for the separate student evidence notes in `drafting.md`. A supported result can be drafted while neighboring, unresolved results stay in the verification list.

## 11. Reproducibility

- Number the scripts in run order (`01_audit`, `02_clean`, `03_descriptives`, `04_confirmatory`, `05_robustness`, `06_exploratory`, `07_figures`) and provide one command or master script that runs them all.
- Set and record a random seed wherever simulation, bootstrapping, or random splits are used.
- Record software and package versions.
- Relative paths only.
- Write a short README: what each script does, what it reads, what it writes.
- If the analysis is done in point-and-click software (SPSS, jamovi, JASP), save the syntax or the project file and export the output tables: these are the "scripts" and "outputs".
- After any change to data or scripts, rerun everything and refresh the number log before touching the text.

## 12. Presenting results to the student

At the Phase 4 checkpoint show, in this order: the participant flow, what the checks revealed, the verdict on each hypothesis with estimate and interval, what the robustness checks say, and the exploratory findings. State null and contrary results first, not last. Make sure the student can explain each test in their own words before it goes into the text.

## Checklist

- [ ] Raw data untouched; all cleaning in scripts
- [ ] Audit report written; exclusions applied only by pre-specified rules
- [ ] Participant flow table reconciles with every N in the output
- [ ] Baseline balance and differential attrition reported
- [ ] Reliability and manipulation check reported
- [ ] Assumptions checked; fallbacks logged as deviations
- [ ] Each confirmatory test matches the protocol and has a verdict
- [ ] Effect sizes and confidence intervals for every test
- [ ] Robustness checks reported in full
- [ ] Exploratory analyses in a labelled section
- [ ] Every value in the number log has an identifiable analysis procedure and an exact output locator
- [ ] The whole pipeline reruns from raw data with one command

## Comparing manuscript passages to analysis output

Run python3 scripts/result_audit.py results.txt output.json manifest.json --strict on a text export of the results only. Omit --strict for whole chapters with dates and page numbers, then inspect unmapped numbers in the JSON report. Check the final PDF text too. Use an analysis-generated named JSON object, for example {"visit":{"gap":2.675}}. Prepare the separate manifest from the intended comparisons before checking the prose.

    [{"id":"gap","template":"La differenza tra A e B è di {{visit.gap|2}} punti percentuali.","comma":true}]

Each template must match once, whitespace normalized. Fields use dotted paths or zero-based array indices, with decimal places 0–9 after the vertical bar. The example renders 2,68 by half-up rounding. Preserve signs and scale in the source field. Never round the inputs first or silently convert a proportion to percent. Map every estimate, denominator, interval and test to the same verified row and name the comparison and unit. Keep fixed design constants separate. Resolve every alert against the original output and independently check the meaning of the template and data provenance. Unmapped prose can still contradict a matched statement.

When a question asks how two estimates differ on the same observations, calculate uncertainty for the paired difference if possible. Report its interval separately from the interval of either estimate. For sparse cells identify degenerate empirical draws and quantify sensitivity. Disclose late additions to exploratory breakdowns.
