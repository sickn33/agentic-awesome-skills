---
name: data-scientist
description: "Plan or review statistical analyses, identify leakage, compare predictive models to baselines and report uncertainty for a concrete decision."
risk: critical
source: community
date_added: '2026-02-27'
---

# Data science and model evaluation

## When to Use

Use this skill when a team needs a defensible estimate, a predictive baseline, an explanation of a surprising result or a review of a claimed model improvement. Choose the method from the question. A ranking model and an experiment to measure the effect of acting on that ranking answer different questions.

## Prerequisites

Identify the decision, data owner, authorized sources and delivery constraints. Record the dataset version, observation unit, analysis period, available history, outcome window, cost of errors and evidence needed to change the decision. For design-only requests, work from a schema and clearly mark unobserved values.

## Audit the inputs

- Reconcile row counts, distinct entities, timestamp coverage, units, invalid values and join cardinalities. Compare missingness by cohort and time. Preserve raw values and record each exclusion.
- Identify where observations depend on one another, such as multiple sessions per account or stores within a region. Use the independent unit for the split and uncertainty estimate.
- For predictions, compare the time each field became available with the actual prediction time. Use the versions of features that were available then. Check data recorded retrospectively, label delays and duplicates across splits.
- Inspect distributions and outliers on the development data. Distinguish collection errors from rare but valid events. Keep a log of decisions made after looking at outcomes.

## Match the analysis to the question

| Question | Start with | What can invalidate the answer |
| --- | --- | --- |
| What changed? | Counts, rates, distribution plots, cohort mix and a common baseline period | Incomplete windows, changed definitions or pooled rates hiding segment shifts |
| What predicts an outcome? | A simple model against the existing rule on identical held-out units | Leakage, selection on the test set or a metric that ignores error costs |
| What will happen next? | Last observed value or seasonal baseline, rolling origins and horizon-specific error | Revisions, gaps, future regressors unavailable at the forecast origin |
| Which groups behave similarly? | Domain-relevant features, scaling and cluster stability under resampling | Results driven by one unit scale, identifier or initialization |
| What caused a difference? | Randomization and assignment checks, or an explicit observational identification strategy | Interference, selective follow-up, uncontrolled confounding or adjusting for effects of treatment |

For an experiment, state the allocation unit, primary outcome, minimum meaningful effect, stopping rule and handling of multiple comparisons up front. For an observational comparison, explain the assumptions needed to identify an effect. If they cannot be defended, report associations and plausible alternatives.

## Evaluate a candidate

1. Reserve an untouched final holdout. Use group-aware or chronological validation when the decision requires it. Fit feature generation, imputation, scaling, selection and the estimator within each training fold.
2. Fix a baseline, primary metric, acceptance criterion and guardrail before comparison. Tune model settings, calibration and decision thresholds on development data only. Document the search and compute budget.
3. Assess the chosen model and baseline on the same held-out cases. Report absolute differences and uncertainty at the correct unit. Check calibration for probabilities and inspect failures by time and supported subgroups.
4. If the result falls short, report the failure. Further tuning after seeing the final comparison requires fresh evaluation data before making a new performance claim.

The [predictive modeling workflow](resources/predictive-modeling.md) includes a split selection table, task-specific baselines and a synthetic grouped-classification example. Use the project's available SQL, Python or R tools. Introduce more complex estimators only when the error analysis and operational constraints justify them.

## Example

A fictional queue receives 100 cases, including 10 that need review. The proposed classifier flags 12. Eight flagged cases need review, four do not, and two needed cases are missed.

| Rule | Correct decisions | Missed cases | Unnecessary reviews |
| --- | ---: | ---: | ---: |
| Flag none | 90 | 10 | 0 |
| Proposed classifier | 94 | 2 | 4 |

Precision is 8/12, or 66.7%, and recall is 8/10, or 80%. A team able to review just 10 cases cannot use the proposed threshold as-is. Select a capacity-aware rule on validation data and measure recall at that capacity on a fresh holdout. The table cannot reveal which cases would remain in the top ten.

## Output

Return the estimate or baseline comparison, uncertainty, sample sizes, sensitivity checks and limits on what can be concluded. Include a reproducible extraction and calculation path, environment versions, seeds and exclusions. Separate completed calculations from proposed experiments. For a deployed decision, identify the label delay, performance slices and conditions for reassessment. For coordinate systems and raster alignment, see [Geospatial Python](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/geospatial-python/SKILL.md).

## Network and side effects

Use approved data in its authorized environment. Obtain separate permission for external tracking, sharing records, paid computation or deployment.

## Limitations

Redact personal records and suppress identifying slices. Predictive performance cannot establish causation, regulatory compliance, fairness or production readiness. State which criteria remain unverified.
