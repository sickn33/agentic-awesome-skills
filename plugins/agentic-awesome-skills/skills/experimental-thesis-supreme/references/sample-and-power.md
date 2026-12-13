# Sample size and statistical power

Power analysis answers **how many independent units are needed to detect an effect that matters**, or, with a fixed sample, **what effects can be detected**. Four quantities are tied together for any test: sample size, effect size, significance level (α), and power (1 − β). Fix three and the fourth follows.

Decide the **`inferential_goal`** first—it drives the null boundary, the assumed true effect used for planning, the Type I error calibration scenario, and the wording of results:

| `inferential_goal` | Null boundary | Assumed true effect for power planning | Calibration check (Type I error ≈ α) |
|---|---|---|---|
| **`nhst-vs-zero`** (standard superiority) | `effect = 0` | SESOI or prior/pilot estimate (`> 0`) | Simulate at `true_effect = 0` |
| **`minimum-effect-vs-sesoi`** (demonstrate effect exceeds SESOI) | `effect = SESOI` | **Strictly larger than SESOI** (`true_effect > SESOI`)—if you plan at `true_effect == SESOI`, expected rejection rate is only `α` (e.g., 5%), not 80% | Simulate at `true_effect = SESOI` (boundary of the null) |
| **`equivalence-tost`** (rule out effects ≥ SESOI) | `|effect| = SESOI` | `true_effect = 0` (or small expected effect strictly inside `(-SESOI, +SESOI)`) | Simulate at `true_effect = ±SESOI` |

The closed-form `power.py` helpers cover standard `nhst-vs-zero` tests. For `minimum-effect-vs-sesoi`, `equivalence-tost`, precision targets, or complex models, simulate with `scripts/simulate_power.py` (see `power-simulation.md`) using the exact decision rule from `study/protocol.md` and state which method was used.

## 1. Six ways to justify a sample size

Name which one applies. All are legitimate when stated honestly; the last is not.

1. **Whole population measured** (e.g. every employee of a small firm).
2. **Resource constraints** — time, money, access. Very common for theses. Pair it with a sensitivity analysis (section 5).
3. **Precision** — the sample needed for a confidence interval of a target width.
4. **A priori power analysis** — the sample needed to detect a stated effect with stated power.
5. **Heuristic** — a rule of thumb or the field's convention. Weak; say so.
6. **No justification** — not acceptable in a thesis.

## 2. The decision that drives everything: the effect size

A power calculation is only as trustworthy as the effect size fed into it. **Do not invent a number.** In order of preference:

1. **Smallest effect size of interest (SESOI)** — the smallest effect that would change a decision or matter theoretically. Use it as a planning effect for a test against zero or as the applicable null boundary for a threshold or equivalence test. For a minimum-effect test, justify a separate planning effect above that boundary.
2. **Estimate from a prior study or pilot**, with its uncertainty and selection bias considered. Small pilots are imprecise and published effects tend to be inflated. Use a range, not a point.
3. **Convention** (Cohen's small, medium, large) only as a last resort, and say so explicitly.

Benchmarks and conversions between d, f, r, η², odds ratios, h, and w are in `power-effect-sizes.md`.

## 3. Running the calculations

From the skill’s scripts directory, use Python with NumPy, SciPy and statsmodels. Some simulation examples use pandas. Matplotlib is needed for plotting. In an existing environment replace the uv invocation below with python3 - and the same input block. The optional uv examples may download packages.

```bash
cd <skill-dir>/scripts
uv run --with statsmodels --with scipy --with pandas --with matplotlib python - <<'EOF'
from power import sample_size, power, mde, power_curve

# Two independent groups, Cohen's d = 0.5, two-sided, 80% power -> 64 per group
print(sample_size(test="t_ind", effect_size=0.5, power=0.80, alpha=0.05))

# Fixed n = 60 per group: minimum detectable d at 80% power -> 0.52
print(mde(test="t_ind", nobs1=60, power=0.80, alpha=0.05))

# One-way ANOVA, 3 groups, Cohen's f = 0.25 -> 159 in TOTAL
print(sample_size(test="anova", effect_size=0.25, k_groups=3, power=0.80))

# Two proportions, 40% vs 55% -> 173 per group
print(sample_size(test="two_proportions", prop1=0.40, prop2=0.55, power=0.80))

# One added predictor in a regression with 4 predictors, f2 = 0.05 -> 159 total
print(sample_size(test="linear_regression", effect_size=0.05, df_num=1, k_total=4, power=0.80))

# Power curve figure for the thesis
power_curve(test="t_ind", effect_size=0.5, n_range=range(10, 120, 5), save="power_curve.png")
EOF
```

Supported `test=` values: `t_ind`, `t_paired`, `t_one`, `anova`, `two_proportions`, `one_proportion`, `correlation`, `chi2`, `linear_regression`.

Reading the return values:

- two-sample tests return **n for group 1**; group 2 is `ceil(ratio × n1)`;
- `anova` returns the **total** n, rounded to a multiple of the number of groups;
- paired tests count **pairs**;
- one-sided tests use a signed effect and `alternative="larger"` or `"smaller"`.

Argument tables for every test are in `power-closed-form-recipes.md`.

### When closed-form assumptions do not fit: simulate

For logistic regression, mixed or repeated-measures models, clustered data, mediation, interactions in complex designs, or equivalence tests, simulate: generate data under the assumed truth, analyze them with the *exact* planned model, repeat thousands of times, and take power as the share of significant replicates.

```bash
uv run --with statsmodels --with scipy --with pandas --with matplotlib python - <<'EOF'
from simulate_power import simulate_power, example_two_group_difference
gen_and_test = example_two_group_difference(effect=0.5, sd=1.0, alpha=0.05)
print(simulate_power(gen_and_test, n=64, n_sims=2000, seed=0))
EOF
```

For a one-sided minimum-effect t-test in two independent groups, subtract the SESOI from each value in the treatment group, then test the shifted difference against zero in the prespecified direction. Simulate the planned true difference and repeat at the SESOI to check Type I error. Keep the SESOI in outcome units and use the exact variance assumption planned for analysis.

Check the rejection rate at the relevant null boundary against α with Monte Carlo uncertainty. Report the Monte Carlo confidence interval, the number of simulations, the seed, and every data-generating assumption. Full patterns are in `power-simulation.md`.

## 4. Adjustments people forget

- **Dropout and unusable responses.** Power gives the n to be *analyzed*. Inflate the n to *recruit*: `n_recruit = ceil(n_analyzed / (1 − exclusion_rate))`. Estimate the rate from the pilot or from similar studies (failed attention checks, incomplete responses).
- **Multiple comparisons.** If m tests share one hypothesis family with a Bonferroni-type correction, power each at the corrected α (α/m). State which claims are primary and need adequate power.
- **Interactions.** An interaction usually needs a much larger sample than a main effect of similar size. If the interaction is the primary hypothesis, power for it specifically, by simulation.
- **Clustering.** If participants are grouped (classes, shops) and groups are randomized, independent-observation formulas overstate power badly. Simulate the clustered design.
- **One- versus two-sided.** Two-sided is the default. A one-sided test must be justified and fixed in advance.
- **Unequal groups.** If allocation is fixed by design, pass `ratio=`.
- **Within-subject designs.** Power depends on the correlation between repeated measures; state the assumed value and its source.
- **Match the method to the model.** Do not use a t-test formula for a study that will be analyzed with a logistic regression.

## 5. Fixed or already-collected sample: sensitivity analysis

When the sample is constrained, or the data already exist, invert the question: with this N, what is the smallest effect detectable at 80% power? Use `mde(...)` when its test matches the zero-null design. For a threshold test, vary the assumed true effect while keeping the null threshold fixed. For equivalence, vary plausible true effects within the margins using the planned TOST. Judge the resulting sensitivity in light of the literature.

**Never compute post-hoc ("observed") power** from the effect just estimated. It is circular: it restates the p-value and adds no information. Report the minimum detectable effect and the confidence interval around the observed effect instead. If the supervisor asks for observed power, explain the problem and offer the sensitivity analysis.

## 6. The deliverable is a range, not a number

Always recompute across a plausible range of effect sizes and show a power curve or a small table. A single n hides the biggest source of uncertainty.

| Assumed effect (d) | n per group at 80% power |
|---|---|
| 0.40 | … |
| 0.50 | … |
| 0.60 | … |

Fill the table from the script output, never from memory.

## 7. Reporting template

A defensible statement contains every input, so a reader can reproduce it. Adapt:

> An a priori power analysis was conducted to determine the sample size needed to detect [a between-group difference of d = …], which was considered the smallest effect of interest because […]. With α = .05 (two-sided) and power = .80, a [two-sample t-test] requires n = … per group (… total; statsmodels version …). Allowing for …% exclusions, … participants were recruited. A sensitivity analysis showed that the required n ranges from … to … per group across plausible effects of d = …–… (Figure X).

For a resource-constrained sample:

> The sample size was determined by [constraint]. A sensitivity analysis showed that, with n = … per group, α = .05 (two-sided) and power = .80, the design could detect effects of d ≥ …. Effects reported in comparable studies range from … to … [citations].

For simulation, also state the data-generating assumptions, the number of simulations, the seed, and the Monte Carlo interval.

## Checklist

- [ ] The type of sample size justification is named
- [ ] The effect size has a stated, defensible basis
- [ ] α, power, and sidedness are stated
- [ ] The power method matches the planned analysis
- [ ] A sensitivity range or power curve is reported, not a single number
- [ ] Recruited n is inflated for expected exclusions
- [ ] Multiple comparisons and clustering are accounted for
- [ ] No observed power anywhere
- [ ] Software, versions, and seeds are recorded
