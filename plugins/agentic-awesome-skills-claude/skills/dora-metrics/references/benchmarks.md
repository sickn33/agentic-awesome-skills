# DORA benchmarks and rating rules

## Reported DORA 2024 performance clusters

These are the DORA 2024 Accelerate State of DevOps report clusters (page 13). They are survey snapshots, not monotonic thresholds: the 2024 high cluster had a higher change failure rate than the medium cluster, and both high and medium reported failed deployment recovery time as less than one day, with low starting at one week.

| Metric | Elite | High | Medium | Low |
|---|---|---|---|---|
| Deployment frequency | on demand (multiple deploys per day) | daily to weekly | weekly to monthly | monthly to every 6 months |
| Change lead time | < 1 day | 1 day to 1 week | 1 week to 1 month | 1 to 6 months |
| Change failure rate | 5% | 20% | 10% | 40% |
| Failed deployment recovery time | < 1 hour | < 1 day | < 1 day | 1 week to 1 month |
| Deployment rework rate | no published level | | | |

## Derived rating bands used by this skill

The ratings below apply whether you compute the metrics by hand (see SKILL.md) or with the optional script. They are derived monotonic bands, not the report's cluster labels:

- **Deployment frequency** (per week): elite ≥ 7, high ≥ 1, medium ≥ 12/52, else low.
- **Lead time** (median hours): elite < 24, high < 168, medium < 720, else low.
- **Change failure rate**: elite ≤ 5%, high ≤ 20%, medium ≤ 40%, else low. In 2024 the high cluster (20%) had a *higher* failure rate than the medium cluster (10%), so the report's own numbers are not monotonic. This skill uses a monotonic scale, which rates a 10% team "high", one level kinder than the report's cluster.
- **Recovery time** (median hours): elite < 1, high < 24, medium < 168, else low. The report gives both high and medium as less than one day and leaves a gap before low's one week to one month. The derived bands assign 1 day to 7 days to medium, so every computed median receives exactly one rating.
- **Rework rate** is reported, never rated: DORA added it in 2024 without performance levels.

Treat a level as a conversation starter, not a grade. The DORA team itself warns against using the metrics to compare teams or individuals.
