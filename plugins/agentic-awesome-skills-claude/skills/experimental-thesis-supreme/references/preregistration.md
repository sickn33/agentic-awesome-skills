# Analysis plan and pre-registration

A pre-analysis plan fixes every analytical decision before the data arrive. Its purpose is to stop reasonable-looking choices made after seeing the data from inflating false positives, even without any intent to cheat. For a thesis it has a second benefit: the plan becomes the first draft of the Methods chapter.

A thesis does not need a public registration to benefit. At minimum, write the plan in `study/protocol.md`, date it, and send it to the supervisor before new data collection or before the planned analysis of existing data. For existing data, disclose prior access and relevant results already seen. A public registration is stronger and worth doing when the study is confirmatory.

## 1. Where to register

Check each registry's current terms before relying on the details below.

- **OSF Registries** — free-form documents, attachments (code, stimuli), versioning, optional embargo; timestamped and immutable once confirmed. Best for designs with supplementary materials.
- **AsPredicted** — a short structured question format, private until the authors make it public. Good for simple designs with few analytical degrees of freedom.
- **AEA RCT Registry** — for randomized trials, especially in economics; structured around intervention, outcomes, randomization unit, and power.
- **Registered Report** — a journal reviews introduction and methods before data collection. Rarely relevant for a thesis; needs much more lead time.

## 2. Structure of the plan

1. Study information (title, author, supervisor, timeline, registry).
2. Theoretical motivation and hypotheses, each at three levels (see `question-and-hypotheses.md`).
3. Design (conditions, randomization, blinding).
4. Sampling and recruitment (population, channel, eligibility, target N with its justification, stopping rule).
5. Variables and measurement (exact wording, coding, index construction).
6. Analysis plan (models, tests, decision rules, corrections).
7. Contingency plans.

**Write for a reader.** Every decision must be decidable from the plan alone by someone who does not know your habits. "The usual approach" is not a specification.

## 3. Specifying the analysis

### Classify every planned analysis

- **Locked** — primary hypothesis tests; cannot be changed.
- **Conditional** — run only if a pre-specified condition is met ("if the manipulation check passes, estimate the interaction model").
- **Exploratory** — clearly labelled, hypothesis-generating, with uncontrolled error rates.

### Decision rules

For each confirmatory hypothesis, state beforehand what counts as support, as falsification, and as inconclusive: the test statistic, α, the SESOI, and the mapping. Keep **statistical difference from zero** distinct from **practical relevance above the SESOI**:

- **Testing against zero (NHST):** *If `p < α` and the estimate is in the predicted direction, the null of zero effect is rejected.* Note: a point estimate ≥ SESOI with `p < α` does **not** by itself demonstrate that the true effect exceeds the SESOI if the confidence interval extends below it.
- **Demonstrating an effect larger than the SESOI (minimum-effect test):** *If the one-sided minimum-effect test against the SESOI is significant at `α` (equivalently, the relevant bound of the confidence interval exceeds `[SESOI]`), the study supports an effect exceeding the practical threshold.*
- **Ruling out meaningful effects (equivalence test / TOST):** *If the equivalence test rejects effects at least as large as `[SESOI]`, the hypothesis is not supported (practically equivalent to zero).*
- **Otherwise:** *The result is inconclusive* (neither exceeds the threshold nor rules it out).

Every threshold must be justified from the design, the literature, and the decision context. Illustrative numbers are not defaults.

### Exact models

Write each primary model in formal notation or code: dependent variable, every independent variable, interaction terms, covariates, clustering, estimator. "We will control for demographics" is insufficient: name every variable and how it is coded.

### Stopping rule

State when collection ends: at a fixed N, at a fixed date, or whichever comes first. Looking at results and stopping when they are significant is not a stopping rule.

### Exclusions, missing data, outliers

Fix in advance: eligibility, attention-check and speeding rules, duplicate handling, how missing data are treated (and why), how outliers are defined and treated. Commit to reporting results with and without exclusions.

### Multiple testing

Define which tests form a family and the correction used (Bonferroni or Holm for family-wise error; Benjamini–Hochberg for false discovery rate). Document the family groupings and why.

## 4. Analysis code on simulated data

The gold standard: generate a mock dataset matching the expected structure (variable names, types, plausible distributions, sample size, some missingness), write the full analysis to run on it, and keep or register the code with the plan.

Why code and not just prose: code settles what prose leaves open (how a covariate is centred, what happens to a case missing one item) and surfaces specification errors before collection.

The code should cover: (1) import and cleaning, (2) variable construction, including indices, recodes, and exclusions, (3) primary models, (4) conditional models with their triggers, (5) planned figures, (6) robustness checks.

For a thesis this pays twice: when the real data arrive, the analysis is already written, and the same scripts feed `analysis/output/`. Never let the simulated dataset sit where it could be mistaken for real data: name it `SIMULATED_…` and keep it out of `data/raw/`.

## 5. Contingency planning

Name the ways the study can go wrong and bind the response *before* seeing data. All thresholds below are placeholders to be justified.

- **Manipulation check fails.** Report the intention-to-treat estimate regardless; investigate moderators of uptake as exploratory; do not selectively exclude without a pre-specified rule.
- **Excessive or differential dropout.** Define a threshold; if exceeded, compare completers and non-completers on observables and report a sensitivity analysis under different missing-data assumptions.
- **Baseline imbalance.** State which variables will be checked and the response (report adjusted and unadjusted estimates).
- **Sample shortfall.** State the minimum N below which confirmatory analysis will not be run, the sensitivity analysis to report at the achieved N, and whether the study is then reframed as exploratory.
- **Low scale reliability.** State what happens (for example, analyze the pre-specified strongest item and report the full index as a robustness check).
- **Assumption violations.** State the fallback test (for example Welch instead of Student, a robust or non-parametric alternative).

For complex cases use explicit if–then trees: "If X holds, use Model A; if not, use Model B and report the deviation."

## 6. Recording deviations

Plans change. Hiding the change is the problem, not the change. Log each deviation in `study/deviations.md` with four parts:

1. **What changed** — the specific analysis, variable, or procedure.
2. **Why** — the substantive or methodological reason.
3. **Impact on severity** — is the test now more or less capable of proving the hypothesis wrong?
4. **Impact on validity** — does it improve or degrade construct, internal, or external validity?

Distinguish **principled** deviations (fixing a validity problem found after the plan was fixed) from **convenience** deviations (changing the analysis because the planned one gave unfavourable results). The first can strengthen a study; the second destroys its credibility.

Document the original plan, change, reason, timing and prior access to results. Report both analyses when the planned procedure remains valid and feasible. If it fails or cannot be applied, record why and what could not be estimated. Keep any replacement clearly identified.

## 7. Timing

- Fix the plan after the design is final and the code runs on simulated data, and before any data are collected. The timestamp must precede the first response.
- Ethics approval and registration are separate. If ethics review forces a design change, update the plan and document it.
- If the design changes after a pilot, create a new version that references the original; keep the original intact.
- In the thesis, add an appendix table mapping each element of the plan to the section where it is reported, with deviations flagged.

## 8. Existing data, secondary-data pre-registration, and retrospective mode

Separate **when the data were collected** from **when the relevant outcomes were inspected**:

- **Secondary-data pre-registration (data exist, outcomes not yet inspected or prior knowledge transparently bounded):** you *can* pre-register an analysis plan on existing/archival data (e.g., using OSF's Secondary Data Preregistration template). State explicitly when the dataset was created, its exact version, and precisely what the researcher already knew or inspected before locking the plan (e.g., codebook only, summary demographics, or prior published waves).
- **Retrospective plan (primary data collected before fixing the plan, no inferential peeking yet):** write and date the plan before running any inferential analysis, and state plainly in Methods that the plan was specified after collection and before analysis.
- **Post-hoc / exploratory (outcomes already inspected):** say so openly and label all analyses decided after seeing the results as exploratory. Never claim pre-registration for analyses chosen after seeing the data.
- In all cases, report every measure analyzed and every condition run, not only those that "worked".

## Checklist

- [ ] The plan is dated before data collection and shared with the supervisor (or registered)
- [ ] Every analysis is classified as locked, conditional, or exploratory
- [ ] Support, falsification, and inconclusive criteria are stated for each confirmatory hypothesis
- [ ] Every threshold is justified rather than defaulted
- [ ] Primary models are written in notation or code, with every variable named
- [ ] The stopping rule is stated
- [ ] Exclusion, missing-data, and outlier rules are fixed
- [ ] The multiple-testing procedure and families are specified
- [ ] The analysis code runs on a simulated dataset
- [ ] Contingencies are written for manipulation failure, dropout, imbalance, shortfall
- [ ] The four-part deviation record and side-by-side reporting are committed to
