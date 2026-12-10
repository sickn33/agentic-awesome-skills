# Study protocol

> Fill in one block at a time. Date the document and send it to the supervisor **before** data collection starts. Leave nothing implicit: a reader who does not know you must be able to run the study and the analysis from this file. Write `[TO VERIFY: …]` where information is missing; never fill a gap with a guess.

- **Version:** … · **Date fixed:** …
- **Design track:** `randomized-experiment` | `quasi-experiment` | `observational-survey` | `secondary-data` *(mark inapplicable blocks below as `N/A — reason`)*
- **Data existence vs outcome knowledge:** data not yet collected / data already collected (prior knowledge of outcomes: none / partial — specify / full — exploratory)
- **Seen by supervisor on:** …
- **Registration:** none / OSF / OSF Secondary Data / AsPredicted / other, with identifier and URL

## 1. Research question

>

## 2. Hypotheses

Repeat the block for each hypothesis.

### H1

- **Tier:** primary / secondary / exploratory
- **Inferential goal:** `nhst-vs-zero` | `minimum-effect-vs-sesoi` | `equivalence-tost`
- **Conceptual:**
- **Operationalized:**
- **Statistical:** test, estimand, sidedness, α, null boundary, assumed true effect for planning (distinct from SESOI when goal is `minimum-effect-vs-sesoi`)
- **Rationale** (theory and sources):
- **Rival explanation(s):**
- **Smallest effect size of interest and its justification:**
- **Supported if:**
- **Not supported if:**
- **Inconclusive if:**

## 3. Design (or Secondary Data Provenance)

- **Type:** between / within / mixed / factorial / quasi-experimental / observational-survey / secondary-data
- **Conditions** *(experiments/quasi-experiments; otherwise `N/A — no manipulation`)*: what each participant sees; what is identical across conditions
- **Unit and method of randomization** *(randomized designs; otherwise `N/A — no random assignment`)*: tool, settings
- **Blinding:**
- **Secondary-data provenance** *(if `secondary-data`, else `N/A`)*: dataset name, version/release date, source institution, sample construction filters, transformations, and exact prior exposure to the dataset before fixing this plan
- **Why this design and not the alternatives:**

## 4. Participants

- **Target population:**
- **Recruitment channel and incentives:**
- **Eligibility criteria:**
- **Sample size justification type:** a priori power / resource constraint with sensitivity analysis / precision / other
- **Inputs:** effect size and its source …; α …; power …; sidedness …; test …
- **Result:** n analyzed per condition …; total …
- **Expected exclusion rate and its source:** … → **n to recruit:** …
- **Sensitivity range** (table or curve from `scripts/power.py`):
- **Stopping rule:**
- **Minimum N below which confirmatory analysis is not run:**

## 5. Measures

| Variable | Role | Items and exact wording (or reference to `instrument.md`) | Response scale | Coding and index construction | Source |
|---|---|---|---|---|---|
| | IV / primary DV / secondary DV / covariate / check | | | | |

- **Manipulation check** (wording, placement):
- **Attention and comprehension checks** (wording, placement):
- **Reliability threshold and what happens below it:**

## 6. Procedure

Step by step, from invitation to debriefing, with the order of blocks and the expected duration.

1.

**Pilot:** content pilot (when, n, changes made) · soft launch (when, n, issues found)

## 7. Analysis plan

### Data preparation

- **Exclusion rules** (each with its exact criterion):
- **Missing data:**
- **Outliers:**
- **Variable construction:**

### Preliminary checks

- Baseline balance on:
- Reliability:
- Manipulation check:
- Assumption checks and the fallback for each:

### Confirmatory models

| Hypothesis | Model in full (outcome ~ predictors, covariates, estimator) | Status | Test and decision rule |
|---|---|---|---|
| H1 | | locked / conditional on … | |

- **Multiple-testing family and correction:**
- **Software and versions:**

### Robustness checks

-

### Planned exploratory analyses

-

### Analysis code

- Location of the scripts: `analysis/scripts/`
- Tested on a simulated dataset (`SIMULATED_…`) on: …

## 8. Contingencies

| If… | Then… |
|---|---|
| The manipulation check fails | |
| Dropout exceeds …% or differs between conditions by more than … | |
| Baseline imbalance on … | |
| The achieved N is below … | |
| Scale reliability is below … | |
| A model assumption is violated | |

## 9. Ethics and data

- **Ethics review:** required / not required; status; reference
- **Informed consent** (text in `instrument.md`):
- **Personal data collected and why:**
- **Anonymization, storage, retention:**
- **Deception and debriefing:**

## 10. Pre-collection lock

- [ ] Final hypotheses confirmed by the student
- [ ] One primary measure per hypothesis, frozen
- [ ] Sample size calculated and realistic
- [ ] Model written out for every confirmatory hypothesis
- [ ] Exclusion and missing-data rules fixed
- [ ] Instrument piloted
- [ ] Ethics requirements satisfied
- [ ] Protocol seen by the supervisor

**Locked on:** …

After the lock, this file is not edited. Changes go in `deviations.md`, each with: what changed, why, impact on severity, impact on validity.
