---
name: data-storytelling
description: "Turn verified numbers into a decision brief, dashboard or slide sequence with traceable comparisons, accessible charts and explicit uncertainty."
risk: safe
source: community
date_added: "2026-02-27"
---

# Data storytelling

## When to Use

Use this skill for a quarterly review, executive summary, analytical report or presentation that asks an audience to make a decision. If the denominator or source is disputed, reconcile it first. A sharper headline cannot rescue an unsupported result.

## Prerequisites

Identify the audience and decision. Obtain the approved source table, date of extraction, metric definitions and comparison period. Find out what the reader would otherwise choose and which evidence could change their mind.

## Build the story from evidence

1. **Write a claim register.** For every headline figure record the source and cell or query, population, numerator, denominator, unit, period, calculation and rounding. Label each claim as observed, inferred or projected.
2. **Choose a comparison.** Prefer a decision-relevant baseline such as a prior complete period, an agreed target or a comparable group. Check equal observation windows, changing segment mix, exclusions and denominator size.
3. **Test the explanation.** Look for a conflicting segment, alternative definition or missing observation that could reverse the conclusion. If a data gap could change the decision, make resolving it the next action.
4. **Draft the headline.** Name the metric, change and context in one sentence. Use percentage points for the difference between percentages and name the baseline for relative changes. Leave relative growth undefined for a zero baseline.
5. **Make the request.** Give the proposed action, owner, decision date and evidence that would trigger a reassessment. Keep a projected benefit tied to its assumptions.

## Examples

The cases below use synthetic data. They illustrate calculations and possible decisions. Replace every input with verified figures for an actual report.

### A problem worth investigating

Of 500 customers who left last quarter, 365 left during their first 90 days. That is 73% of departures. To estimate the risk of leaving early, obtain the count of eligible new customers with a full 90-day observation window, including those who stayed.

A defensible opening is “Most departures occurred in the first 90 days. Which signup cohorts should we investigate?” Show the distribution of departures by tenure and ask the retention lead for a cohort analysis. Multiplying departures by projected lifetime value cannot establish preventable annual losses.

### A trend with competing explanations

A product team introduced a new signup flow and extra support calls in the same quarter. Compare equally mature trial cohorts.

| Metric | Q3 | Q4 | Change |
| --- | ---: | ---: | ---: |
| Trials converting within 30 days | 80/1,000 | 180/1,200 | 8% to 15%, up 7 percentage points |
| Median days to first value among converters | 14 | 5 | Down 9 days |

Relative conversion growth is `(15 − 8) / 8 = 87.5%`. A chart can show when each intervention began. It cannot isolate either intervention's effect. The time measure also excludes trials that never converted. Ask for the full cohort's completion curve and a comparison that separates the two changes before expanding the program.

### A choice between options

A team scores two possible launch regions from 1 to 5. A higher score always means more favorable conditions, including less competitive pressure and greater operational ease. Agree on weights, scoring definitions and mandatory constraints before comparing the options.

| Factor      | Weight | EMEA Score | APAC Score |
| ----------- | ------ | ---------- | ---------- |
| Market Size | 25%    | 5          | 4          |
| Growth      | 30%    | 3          | 5          |
| Competition | 20%    | 2          | 4          |
| Ease        | 25%    | 2          | 3          |
| **Total**   |        | **3.05**   | **4.05**   |

Multiply each score by its weight, then sum each column. APAC leads by 1.00 point. If its growth score drops from 5 to 2, its total falls to 3.15. A further one-point drop in ease would take it to 2.90 and reverse the ordering.

Ask the research owner to verify growth and operating assumptions. Keep a failed mandatory constraint outside the weighting exercise. These hypothetical scores carry no evidence about actual markets.

## Visualize the evidence

| Reader's question | Visual | Check |
| --- | --- | --- |
| What changed over time? | Line chart with labeled events | Keep intervals consistent, mark missing periods and distinguish projections. |
| How do categories compare? | Sorted bars or dots | Start magnitude bars at zero. Use consistent units and a common scale. |
| Where did the total move? | Contribution bars or a waterfall | Reconcile contributions to the headline, including any residual. |
| How uncertain is the ranking? | Points with ranges or a sensitivity table | Explain how each range was obtained and which changes reverse the choice. |

For a progressive reveal, keep the same axes and population while adding the baseline, the important segment and a verified event. Label the series directly, pair color with shapes or text and provide a text summary or accessible table. Use ranges only when the method and inputs support them.

### Example chart

This optional Python example requires Matplotlib. The horizontal line marks the first period's rate. Its label makes the comparison visible without attributing the change to a particular intervention.

```python
import matplotlib.pyplot as plt

periods = ["Q3", "Q4"]
converted = [80, 180]
trials = [1000, 1200]
rates = [100 * n / d for n, d in zip(converted, trials)]
fig, ax = plt.subplots(figsize=(6, 4))
bars = ax.bar(periods, rates, width=0.5, color="#275A82")
for bar, rate, n, d in zip(bars, rates, converted, trials):
    ax.text(bar.get_x() + bar.get_width() / 2, rate + 0.4,
            f"{rate:.0f}% ({n}/{d})", ha="center")
ax.axhline(rates[0], linestyle="--", color="#3F4145", label="Q3 baseline")
ax.set_ylim(0, 20)
ax.set_ylabel("Trials converting within 30 days (%)")
ax.set_title("Trial conversion rose by 7 percentage points")
ax.legend(loc="upper left")
fig.tight_layout()
```

## Choose the format

- **Executive slide.** Use the decision as the title, one annotated chart, the strongest caveat and a specific ask. Keep the denominator and source visible without speaker notes.
- **Presentation.** Move from the baseline to the change, then examine the strongest alternative explanation. Close with the options, their trade-offs and what would justify the next step. Put methods and supporting cuts in an appendix.
- **Dashboard.** Show the headline, comparison period, metric definition, data freshness and active filters. Separate a zero from missing data or an incomplete period. Connect each drill-down to a question the reader can act on.

## Output

Deliver the requested slide, presentation or dashboard with a verified headline, the underlying comparison, an explicit caveat and the next decision.

Before delivery, recompute each headline independently from source counts, check it against the chart and speaker notes, and read the document without the visuals. Flag unsupported comparisons and disclose any chart that has not been rendered or reviewed at its final size.

## Resources

- [Storytelling with Data (Cole Nussbaumer)](https://www.storytellingwithdata.com/)
- [The Pyramid Principle (Barbara Minto)](https://www.amazon.com/Pyramid-Principle-Logic-Writing-Thinking/dp/0273710516)
- [Resonate (Nancy Duarte)](https://www.duarte.com/resonate/)

## Network and side effects

Charts can be prepared locally. Do not upload source data, share a dashboard or distribute the presentation without authorization.

## Limitations

Protect sensitive records and small identifying groups. Label scenarios, confidence intervals and hypotheses distinctly. A change after an event alone cannot establish cause or justify a spending forecast.
