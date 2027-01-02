#!/usr/bin/env python3
"""Zero-token unit-economics, SaaS & voucher-stacking calculator for marketing-prism.

Reconciles CM1 -> CM2 to the penny (explicit Ship+3PL, fees, and non-restockable
return drag), models conservative LTV headroom, and supports both DTC (--demo)
and SaaS (--demo-saas) scenarios. Pure Python stdlib (0 LLM tokens).
"""

from __future__ import annotations

import argparse
import json
import math
import sys


def validate_inputs(**kw: float | int) -> list[str]:
    errs: list[str] = []
    if kw["price"] <= 0:
        errs.append("--price must be > 0")
    for k in ("cogs", "shipping", "fulfillment", "payment_fixed", "reverse_ship", "retention_cost", "ad_budget"):
        if float(kw[k]) < 0:
            errs.append(f"--{k.replace('_', '-')} must be >= 0")
    for k in ("platform_fee_pct", "payment_pct", "creator_pct", "return_rate", "promo_pct", "stack_pct", "restock_pct"):
        v = float(kw[k])
        if not (0.0 <= v <= 1.0):
            errs.append(f"--{k.replace('_', '-')} must be between 0.0 and 1.0 (got {v})")
    if int(kw["moq"]) < 0:
        errs.append("--moq must be >= 0")
    if float(kw["repeat_orders"]) < 1.0:
        errs.append("--repeat-orders must be >= 1.0")
    return errs


def compute(
    price: float,
    cogs: float,
    shipping: float = 0.0,
    fulfillment: float = 0.0,
    platform_fee_pct: float = 0.0,
    payment_pct: float = 0.029,
    payment_fixed: float = 0.30,
    return_rate: float = 0.0,
    restock_pct: float = 0.70,
    reverse_ship: float = 0.0,
    promo_pct: float = 0.0,
    stack_pct: float = 0.0,
    stack_mode: str = "multiplicative",
    creator_pct: float = 0.0,
    moq: int = 0,
    ad_budget: float = 0.0,
    repeat_orders: float = 1.0,
    retention_cost: float = 0.0,
    min_cpa_pct: float = 0.25,
) -> dict:
    errs = validate_inputs(
        price=price, cogs=cogs, shipping=shipping, fulfillment=fulfillment,
        platform_fee_pct=platform_fee_pct, payment_pct=payment_pct,
        payment_fixed=payment_fixed, return_rate=return_rate, restock_pct=restock_pct,
        reverse_ship=reverse_ship, promo_pct=promo_pct, stack_pct=stack_pct,
        creator_pct=creator_pct, moq=moq, ad_budget=ad_budget,
        repeat_orders=repeat_orders, retention_cost=retention_cost,
    )
    if errs:
        raise ValueError("; ".join(errs))

    ship_3pl = shipping + fulfillment

    def waterfall(net_rev: float) -> dict:
        platform_fee = net_rev * platform_fee_pct
        payment_fee = (net_rev * payment_pct + payment_fixed) if net_rev > 0 else 0.0
        creator_fee = net_rev * creator_pct
        fees = platform_fee + payment_fee + creator_fee
        cm1 = net_rev - cogs
        # Return drag: lost net margin + unrecoverable COGS write-off + reverse shipping
        # Note: outbound ship_3pl is already deducted below, so add only incremental return loss
        lost_rev_minus_recovered_cogs = net_rev - (cogs * restock_pct)
        return_drag = return_rate * (lost_rev_minus_recovered_cogs + reverse_ship)
        cm2 = cm1 - ship_3pl - fees - return_drag
        # Conservative LTV headroom: subtract retention/email/support cost on extra orders
        extra_orders = max(repeat_orders - 1.0, 0.0)
        ltv_cm2 = cm2 + extra_orders * (cm2 - retention_cost)
        be_roas = (net_rev / cm2) if cm2 > 0 else None
        return {
            "net_revenue": round(net_rev, 2),
            "cogs": round(cogs, 2),
            "cm1": round(cm1, 2),
            "ship_3pl": round(ship_3pl, 2),
            "fees": round(fees, 2),
            "return_drag": round(return_drag, 2),
            "cm2_first_order": round(cm2, 2),
            "cm2_margin_pct": round((cm2 / net_rev * 100), 1) if net_rev > 0 else 0.0,
            "breakeven_cpa_order1": round(max(cm2, 0.0), 2),
            "breakeven_cpa_ltv": round(max(ltv_cm2, 0.0), 2),
            "breakeven_roas_order1": round(be_roas, 2) if be_roas is not None else None,
        }

    base = waterfall(price)
    single_rev = price * (1.0 - promo_pct)
    single = waterfall(single_rev)

    if stack_mode == "additive":
        stacked_discount = min(promo_pct + stack_pct, 1.0)
    else:
        stacked_discount = 1.0 - (1.0 - promo_pct) * (1.0 - stack_pct)
    stacked_rev = price * (1.0 - stacked_discount)
    stacked = waterfall(stacked_rev)

    moq_cash = moq * cogs
    total_cash_lock = moq_cash + ad_budget

    def units_to_cover(cost: float, cm2: float) -> int | None:
        return math.ceil(cost / cm2) if cm2 > 0 else None

    min_headroom = round(price * min_cpa_pct, 2)
    if stacked["cm2_first_order"] <= 0:
        verdict = "KILL"
        reason = f"Stacked discount ({stacked_discount*100:.1f}% {stack_mode}) goes cash-negative (-${abs(stacked['cm2_first_order']):.2f}/order)."
    elif single["cm2_first_order"] <= 0:
        verdict = "KILL"
        reason = f"Primary promo ({promo_pct*100:.1f}% off) loses money on every order (-${abs(single['cm2_first_order']):.2f})."
    elif base["cm2_first_order"] <= 0:
        verdict = "KILL"
        reason = "Full-price order loses money before ads."
    elif ad_budget > 0 and single["breakeven_cpa_order1"] < min_headroom and repeat_orders <= 1.0:
        verdict = "HOLD"
        reason = f"1st-order CPA ceiling (${single['breakeven_cpa_order1']:.2f}) < {int(min_cpa_pct*100)}% of price (${min_headroom:.2f}) with no verified repeat LTV."
    else:
        verdict = "CLEAR"
        reason = "Positive reconciled CM2 across modeled tiers (still verify against real cold CAC & payback days)."

    return {
        "verdict": verdict,
        "reason": reason,
        "inputs": {
            "price": price, "cogs": cogs, "shipping": shipping, "fulfillment": fulfillment,
            "platform_fee_pct": platform_fee_pct, "payment_pct": payment_pct,
            "payment_fixed": payment_fixed, "return_rate": return_rate,
            "restock_pct": restock_pct, "reverse_ship": reverse_ship,
            "promo_pct": promo_pct, "stack_pct": stack_pct, "stack_mode": stack_mode,
            "creator_pct": creator_pct, "moq": moq, "ad_budget": ad_budget,
            "repeat_orders": repeat_orders, "retention_cost": retention_cost,
        },
        "base": base,
        "single_promo": single,
        "stacked_promo": {**stacked, "effective_discount_pct": round(stacked_discount * 100, 1)},
        "cash_lock": {
            "moq_cash": round(moq_cash, 2),
            "ad_budget": round(ad_budget, 2),
            "total_locked": round(total_cash_lock, 2),
            "units_to_recover_ads_single": units_to_cover(ad_budget, single["cm2_first_order"]) if ad_budget else 0,
            "units_to_recover_total_single": units_to_cover(total_cash_lock, single["cm2_first_order"]) if total_cash_lock else 0,
            "units_to_recover_ads_stacked": units_to_cover(ad_budget, stacked["cm2_first_order"]) if ad_budget else 0,
        },
    }


def compute_saas(
    price_mo: float,
    cogs_mo: float,
    payment_pct: float = 0.029,
    payment_fixed: float = 0.30,
    monthly_churn: float = 0.06,
    trial_to_paid: float = 0.04,
    free_tier_cost_per_user: float = 0.35,
    target_payback_mo: int = 6,
) -> dict:
    if price_mo <= 0 or cogs_mo < 0 or not (0 < monthly_churn < 1) or not (0 < trial_to_paid <= 1):
        raise ValueError("Invalid SaaS inputs (price>0, cogs>=0, 0<churn<1, 0<trial_to_paid<=1).")
    pay_fee = price_mo * payment_pct + payment_fixed
    free_subsidy = (1.0 / trial_to_paid - 1.0) * free_tier_cost_per_user
    cm_mo = price_mo - cogs_mo - pay_fee
    avg_life_mo = 1.0 / monthly_churn
    ltv_gross = cm_mo * avg_life_mo
    ltv_net = ltv_gross - free_subsidy
    cac_cap_payback = max(cm_mo * target_payback_mo - free_subsidy, 0.0)
    return {
        "verdict": "CLEAR" if cm_mo > 0 and cac_cap_payback > 0 else "KILL",
        "price_mo": round(price_mo, 2),
        "cogs_mo": round(cogs_mo, 2),
        "payment_fee": round(pay_fee, 2),
        "cm_per_paid_mo": round(cm_mo, 2),
        "cm_pct": round(cm_mo / price_mo * 100, 1),
        "free_users_per_paid": round(1.0 / trial_to_paid - 1.0, 1),
        "free_subsidy_per_paid": round(free_subsidy, 2),
        "avg_lifetime_mo": round(avg_life_mo, 1),
        "ltv_net_of_free_tier": round(ltv_net, 2),
        "max_cac_for_payback": round(cac_cap_payback, 2),
        "target_payback_mo": target_payback_mo,
    }


def fmt_report(res: dict) -> str:
    b, s, st, cl, inp = res["base"], res["single_promo"], res["stacked_promo"], res["cash_lock"], res["inputs"]

    def money(v: float) -> str:
        return f"-${abs(v):.2f}" if v < 0 else f"${v:.2f}"

    def roas(v: float | None) -> str:
        return f"{v:.2f}x" if v is not None else "NEG (never)"

    def units(v: int | None) -> str:
        return f"{v:,}" if v is not None else "NEVER (loss/unit)"

    mode_lbl = "add" if inp["stack_mode"] == "additive" else "mult"
    lines = [
        f"UNIT MATH VERDICT: [{res['verdict']}] — {res['reason']}",
        f"(CM2 = CM1 - Ship+3PL - Fees - ReturnDrag · restockable={int(inp['restock_pct']*100)}%, rev-ship={money(inp['reverse_ship'])})",
        "",
        "| Tier | Net Rev | CM1 | Ship+3PL | Fees | Return Drag | CM2 (Ord 1) | BE CPA (Ord 1) | BE ROAS |",
        "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
        f"| Full Price | {money(b['net_revenue'])} | {money(b['cm1'])} | {money(b['ship_3pl'])} | {money(b['fees'])} | {money(b['return_drag'])} | {money(b['cm2_first_order'])} | {money(b['breakeven_cpa_order1'])} | {roas(b['breakeven_roas_order1'])} |",
        f"| Single ({inp['promo_pct']*100:.0f}% off) | {money(s['net_revenue'])} | {money(s['cm1'])} | {money(s['ship_3pl'])} | {money(s['fees'])} | {money(s['return_drag'])} | {money(s['cm2_first_order'])} | {money(s['breakeven_cpa_order1'])} | {roas(s['breakeven_roas_order1'])} |",
        f"| Stacked ({st['effective_discount_pct']:.1f}% {mode_lbl}) | {money(st['net_revenue'])} | {money(st['cm1'])} | {money(st['ship_3pl'])} | {money(st['fees'])} | {money(st['return_drag'])} | {money(st['cm2_first_order'])} | {money(st['breakeven_cpa_order1'])} | {roas(st['breakeven_roas_order1'])} |",
    ]
    if inp["repeat_orders"] > 1.0:
        lines.append(f"LTV-adjusted BE CPA ({inp['repeat_orders']:.1f}x orders, -{money(inp['retention_cost'])}/repeat): Full {money(b['breakeven_cpa_ltv'])} · Single {money(s['breakeven_cpa_ltv'])} (not cash-in-hand—check payback days!).")
    if cl["total_locked"] > 0:
        lines.extend([
            "",
            f"Cash locked pre-proof: ${cl['total_locked']:,.2f} (MOQ ${cl['moq_cash']:,.2f} + Ads ${cl['ad_budget']:,.2f})",
            f"Units to recover ads (single / stacked): {units(cl['units_to_recover_ads_single'])} / {units(cl['units_to_recover_ads_stacked'])}",
            f"Units to recover MOQ + ads (single promo): {units(cl['units_to_recover_total_single'])}",
        ])
    return "\n".join(lines)


def fmt_saas(r: dict) -> str:
    return "\n".join([
        f"SAAS MATH VERDICT: [{r['verdict']}] — {r['price_mo']:.2f}/mo plan ({r['cm_pct']:.1f}% CM after COGS & Stripe)",
        f"- Monthly CM / paid customer: ${r['cm_per_paid_mo']:.2f} (COGS ${r['cogs_mo']:.2f} + Stripe ${r['payment_fee']:.2f})",
        f"- Free-tier drag: {r['free_users_per_paid']} free users / paid = ${r['free_subsidy_per_paid']:.2f} subsidy per paid signup",
        f"- Avg lifetime: {r['avg_lifetime_mo']} mo -> Net LTV: ${r['ltv_net_of_free_tier']:.2f}",
        f"- Max CAC for {r['target_payback_mo']}-mo payback (net of free subsidy): ${r['max_cac_for_payback']:.2f}",
    ])


def main() -> int:
    p = argparse.ArgumentParser(description="Zero-token DTC & SaaS unit-economics calculator.")
    p.add_argument("--demo", action="store_true", help="Run sample DTC promo-stack waterfall.")
    p.add_argument("--demo-saas", action="store_true", help="Run sample SaaS churn/Stripe/free-tier math.")
    p.add_argument("--json", action="store_true")
    p.add_argument("--price", type=float, default=39.0)
    p.add_argument("--cogs", type=float, default=7.5)
    p.add_argument("--shipping", type=float, default=6.0)
    p.add_argument("--fulfillment", type=float, default=2.25)
    p.add_argument("--platform-fee-pct", type=float, default=0.0)
    p.add_argument("--payment-pct", type=float, default=0.029)
    p.add_argument("--payment-fixed", type=float, default=0.30)
    p.add_argument("--return-rate", type=float, default=0.05)
    p.add_argument("--restock-pct", type=float, default=0.70, help="Fraction of returned COGS restockable (0.0 for consumables).")
    p.add_argument("--reverse-ship", type=float, default=4.50, help="Reverse shipping / handling cost per returned order.")
    p.add_argument("--promo-pct", type=float, default=0.0)
    p.add_argument("--stack-pct", type=float, default=0.0)
    p.add_argument("--stack-mode", choices=("multiplicative", "additive"), default="multiplicative")
    p.add_argument("--creator-pct", type=float, default=0.0)
    p.add_argument("--moq", type=int, default=0)
    p.add_argument("--ad-budget", type=float, default=0.0)
    p.add_argument("--repeat-orders", type=float, default=1.0)
    p.add_argument("--retention-cost", type=float, default=0.0, help="Email/SMS/support cost per repeat order.")
    p.add_argument("--min-cpa-pct", type=float, default=0.25, help="HOLD if 1st-order BE CPA < pct of price with no LTV.")
    args = p.parse_args()

    try:
        if args.demo_saas:
            res = compute_saas(price_mo=29.0, cogs_mo=2.50, monthly_churn=0.06, trial_to_paid=0.04, free_tier_cost_per_user=0.35, target_payback_mo=6)
            print(json.dumps(res, indent=2) if args.json else fmt_saas(res))
            return 0
        if args.demo:
            res = compute(
                price=39.0, cogs=7.5, shipping=6.0, fulfillment=2.25,
                payment_pct=0.029, payment_fixed=0.30, return_rate=0.06,
                restock_pct=0.0, reverse_ship=5.50,
                promo_pct=0.30, stack_pct=0.25, stack_mode="additive",
                creator_pct=0.10, moq=10000, ad_budget=40000, repeat_orders=1.0,
            )
        else:
            res = compute(
                price=args.price, cogs=args.cogs, shipping=args.shipping,
                fulfillment=args.fulfillment, platform_fee_pct=args.platform_fee_pct,
                payment_pct=args.payment_pct, payment_fixed=args.payment_fixed,
                return_rate=args.return_rate, restock_pct=args.restock_pct,
                reverse_ship=args.reverse_ship, promo_pct=args.promo_pct,
                stack_pct=args.stack_pct, stack_mode=args.stack_mode,
                creator_pct=args.creator_pct, moq=args.moq,
                ad_budget=args.ad_budget, repeat_orders=args.repeat_orders,
                retention_cost=args.retention_cost, min_cpa_pct=args.min_cpa_pct,
            )
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(json.dumps(res, indent=2) if args.json else fmt_report(res))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
