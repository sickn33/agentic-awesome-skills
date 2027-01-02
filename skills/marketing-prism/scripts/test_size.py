#!/usr/bin/env python3
"""Zero-token A/B test sample-size & minimum-spend calculator for marketing-prism.

Models click -> landing-page-view (LPV) drop-off, flags day-of-week bias (<7d),
and supports multi-variant Bonferroni correction. Pure stdlib (0 LLM tokens).
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys


def compute_sample(
    baseline: float,
    mde_rel: float,
    alpha: float = 0.05,
    power: float = 0.80,
    variants: int = 2,
    lpv_rate: float = 0.85,
    cpc: float | None = None,
    daily_visits: int | None = None,
) -> dict:
    if not (0.0 < baseline < 1.0):
        raise ValueError("--baseline must be between 0 and 1.")
    if mde_rel <= 0:
        raise ValueError("--mde-rel must be > 0.")
    if not (0.0 < alpha < 1.0 and 0.0 < power < 1.0):
        raise ValueError("--alpha and --power must be between 0 and 1.")
    if variants < 2:
        raise ValueError("--variants must be >= 2.")
    if not (0.1 <= lpv_rate <= 1.0):
        raise ValueError("--lpv-rate must be between 0.1 and 1.0.")

    p1 = baseline
    p2 = baseline * (1.0 + mde_rel)
    if p2 >= 1.0:
        raise ValueError("Target conversion rate must stay strictly below 1.0.")

    # Bonferroni adjustment when testing multiple challengers against control
    comparisons = variants - 1
    adj_alpha = alpha / comparisons
    nd = statistics.NormalDist()
    z_alpha = nd.inv_cdf(1.0 - adj_alpha / 2.0)
    z_beta = nd.inv_cdf(power)
    p_bar = (p1 + p2) / 2.0
    num = (z_alpha * math.sqrt(2.0 * p_bar * (1.0 - p_bar)) + z_beta * math.sqrt(p1 * (1.0 - p1) + p2 * (1.0 - p2))) ** 2
    n_per_variant = math.ceil(num / ((p2 - p1) ** 2))
    total_lpv = n_per_variant * variants
    total_clicks = math.ceil(total_lpv / lpv_rate)
    expected_conv_total = math.ceil(n_per_variant * p1 + n_per_variant * p2 * comparisons)

    out = {
        "baseline_pct": round(p1 * 100, 2),
        "target_pct": round(p2 * 100, 2),
        "mde_rel_pct": round(mde_rel * 100, 1),
        "variants": variants,
        "alpha": alpha,
        "adj_alpha": round(adj_alpha, 4),
        "power": power,
        "lpv_rate": lpv_rate,
        "per_variant_lpv": n_per_variant,
        "total_lpv": total_lpv,
        "total_clicks_needed": total_clicks,
        "expected_conversions": expected_conv_total,
    }
    if cpc is not None and cpc > 0:
        out["cpc"] = round(cpc, 2)
        out["min_ad_spend"] = round(total_clicks * cpc, 2)
    if daily_visits is not None and daily_visits > 0:
        raw_days = math.ceil(total_lpv / daily_visits)
        out["daily_visits"] = daily_visits
        out["raw_days"] = raw_days
        out["recommended_min_days"] = max(raw_days, 7)
        out["dow_bias_warning"] = raw_days < 7
    return out


def fmt_report(r: dict) -> str:
    lines = [
        f"TEST SIZING ({r['baseline_pct']:.2f}% -> {r['target_pct']:.2f}%, +{r['mde_rel_pct']:.0f}% rel lift, {r['variants']} variants, adj_alpha={r['adj_alpha']}, {int(r['power']*100)}% power)",
        f"- Landing-page views needed: {r['per_variant_lpv']:,} / variant ({r['total_lpv']:,} total LPV, ~{r['expected_conversions']:,} total conversions)",
        f"- Paid clicks needed (@ {int(r['lpv_rate']*100)}% click->LPV): {r['total_clicks_needed']:,} clicks",
    ]
    if "min_ad_spend" in r:
        lines.append(f"- Min paid traffic cost @ ${r['cpc']:.2f} CPC: ${r['min_ad_spend']:,.2f} (excludes ad-platform learning phase)")
    if "recommended_min_days" in r:
        note = "run >=7d for day-of-week coverage (never trust a 48h conversion test)" if r["dow_bias_warning"] else "meets >=7d day-of-week floor"
        lines.append(f"- Min duration @ {r['daily_visits']:,} LPV/day: {r['raw_days']}d statistical -> {r['recommended_min_days']}d practical ({note})")
    return "\n".join(lines)


def main() -> int:
    p = argparse.ArgumentParser(description="Zero-token A/B sample-size & spend calculator.")
    p.add_argument("--demo", action="store_true")
    p.add_argument("--json", action="store_true")
    p.add_argument("--baseline", type=float, default=0.025)
    p.add_argument("--mde-rel", type=float, default=0.25)
    p.add_argument("--alpha", type=float, default=0.05)
    p.add_argument("--power", type=float, default=0.80)
    p.add_argument("--variants", type=int, default=2)
    p.add_argument("--lpv-rate", type=float, default=0.85, help="Fraction of paid clicks reaching landing page.")
    p.add_argument("--cpc", type=float, default=None)
    p.add_argument("--daily-visits", type=int, default=None)
    args = p.parse_args()

    try:
        if args.demo:
            res = compute_sample(0.025, 0.25, lpv_rate=0.85, cpc=1.40, daily_visits=400)
        else:
            res = compute_sample(args.baseline, args.mde_rel, args.alpha, args.power, args.variants, args.lpv_rate, args.cpc, args.daily_visits)
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(json.dumps(res, indent=2) if args.json else fmt_report(res))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
