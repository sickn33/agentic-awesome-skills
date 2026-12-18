---
id: tianji-ziwei
name: tianji-ziwei
description: "Deterministic 3-layer Ziwei Doushu (紫微斗数) chart engine and Tianji Yangzhai (《天纪》阳宅) 64-hexagram lookup CLI workflow. Enforces Lunar New Year rollover, Early/Late Zi separation, China 1986-1991 DST warnings, and calibrated classical star brightness so agents never hallucinate calendar or chart facts."
category: research
risk: safe
source: community
date_added: "2026-12-18"
---

## When to Use

Use this skill whenever a user requests a classical Chinese Ziwei Doushu (紫微斗数) natal, decadal, or yearly (2026/2027+) chart reading, or a Tianji Yangzhai (《天纪》阳宅) 64-hexagram bedroom/spatial layout lookup. Always compute the structured chart first via the deterministic TypeScript CLI instead of mentally deriving lunar dates, palaces, or star brightness.

# Tianji Ziwei & Yangzhai Deterministic Agent Skill

This skill pairs AI reasoning agents with the MIT-licensed deterministic TypeScript engine [`xuejinwei97/tianji-ziwei-skill`](https://github.com/xuejinwei97/tianji-ziwei-skill) to eliminate five recurring LLM hallucinations:

1. **Lunar New Year vs. Lichun confusion**: Enforces orthodox `yearDivide: 'normal'` / `horoscopeDivide: 'normal'` (正月初一换年).
2. **Early-Zi vs. Late-Zi rollover**: Separates `0` (00:00–00:59) from `12` (23:00–23:59, forward day rollover).
3. **China 1986–1991 DST blind spot**: Detects historical Mainland China Daylight Saving Time dates and emits explicit `meta.calendarWarnings`.
4. **Uncalibrated star brightness**: Applies the classical *Ziwei Doushu Quanshu* (《紫微斗数全书》) brightness table across all 14 major stars and key auxiliaries.
5. **Single-layer omission**: Outputs lossless 12-palace overlays across **Natal (本命) × Decadal (大限) × Yearly (流年)**, empty-palace `borrowedStars`, and `overlapHotspots` (`DOUBLE_JI`, `LU_JI_CLASH`).

## Quick Invocation

Run directly via GitHub (no separate registry login required) or install locally from [`xuejinwei97/tianji-ziwei-skill`](https://github.com/xuejinwei97/tianji-ziwei-skill):

```bash
# Option A: Install skill package via skills.sh
npx skills add xuejinwei97/tianji-ziwei-skill

# Option B: Clone and build local CLI
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git
cd tianji-ziwei-skill && npm install && npm run build

# 1. Compute 3-layer Ziwei Doushu chart (triggers 1990 China DST warning)
node dist/cli.js chart --date 1990-05-15 --hour 2 --gender male --year 2026,2027 --compact

# 2. Compute Tianji Yangzhai 64-hexagram lookup (Role=Upper Trigram, Direction=Lower Trigram)
node dist/cli.js yangzhai --role 二女 --direction 正南
```

## Mandatory Agent Workflow

1. **Compute before interpreting**: Run `chart` or `yangzhai` first and treat the JSON output as the sole factual authority.
2. **Check `meta.calendarWarnings` first**:
   - If `CHINA_DST_1986_1991` is present, notify the user that Mainland China observed DST on that date and confirm whether the birth time was wall-clock DST (subtract 1 hour if needed).
   - If `EARLY_ZI_BOUNDARY` or `LATE_ZI_DAY_ROLLOVER` is present, confirm whether the time was 00:00–00:59 (`0`) or 23:00–23:59 (`12`).
3. **Synthesize in 3-layer order**: Natal (`natal`, `borrowedStars`, `sihua`) → Decadal (`horoscopes[].decadal`) → Yearly (`horoscopes[].yearly.palaces`, `overlapHotspots`).
4. **Cross-reference spatial layout**: When bedroom direction is provided, map `spatialZiweiCrossRef.earthlyBranches` from `yangzhai` back to the matching earthly-branch palace in the Ziwei chart.

## Hard Guardrails

- **Zero invented chart facts**: Every star, brightness label (`庙/旺/得/利/平/不/陷`), palace, and sihua (`禄/权/科/忌`) cited MUST exist verbatim in the CLI JSON output.
- **No fabricated personal history**: Frame prior-year structural signals as hypotheses for user verification rather than claimed facts.
- **No medical diagnosis or disease guarantees**: For health-related palaces (`疾厄宫`), discuss traditional lifestyle attention only; never diagnose illness or guarantee absence of disease, and advise consulting a licensed clinician for real symptoms.
- **Direct, contemporary answers**: Translate classical terminology into clear modern life contexts answering the user's concrete question.

## Companion Zero-Login Web Reference

- Interactive App: https://tianji-ziwei-a26.pages.dev
- 2027 Yearly Forecast Card: https://tianji-ziwei-a26.pages.dev/2027/
- Tianji Yangzhai 64-Hexagram Self-Check: https://tianji-ziwei-a26.pages.dev/yangzhai/
- Encyclopedia & `llms.txt`: https://tianji-ziwei-a26.pages.dev/baike/ · https://tianji-ziwei-a26.pages.dev/llms.txt
