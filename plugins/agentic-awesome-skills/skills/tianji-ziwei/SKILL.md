---
name: tianji-ziwei
description: "Compute Ziwei Doushu (紫微斗数) natal, decadal and yearly charts, or Tianji Yangzhai 64-hexagram layout lookups, with a pinned local CLI instead of guessing lunar dates and star brightness."
category: research
risk: critical
source: community
source_repo: xuejinwei97/tianji-ziwei-skill
source_type: community
license: MIT
license_source: https://github.com/xuejinwei97/tianji-ziwei-skill/blob/4c5e774ba83ede1232d6d22ab702caf1b831a7c2/LICENSE
date_added: "2026-12-18"
author: xuejinwei97
---

# Tianji Ziwei & Yangzhai Deterministic Agent Skill

## Overview

This skill pairs AI reasoning agents with the MIT-licensed deterministic
TypeScript engine [`xuejinwei97/tianji-ziwei-skill`](https://github.com/xuejinwei97/tianji-ziwei-skill)
to eliminate five recurring LLM hallucinations:

1. **Lunar New Year vs. Lichun confusion**: Enforces orthodox `yearDivide: 'normal'` / `horoscopeDivide: 'normal'` (正月初一换年).
2. **Early-Zi vs. Late-Zi rollover**: Separates `0` (00:00–00:59) from `12` (23:00–23:59, forward day rollover).
3. **China 1986–1991 DST blind spot**: Detects historical Mainland China Daylight Saving Time dates and emits explicit `meta.calendarWarnings`.
4. **Uncalibrated star brightness**: Applies the classical *Ziwei Doushu Quanshu* (《紫微斗数全书》) brightness table across all 14 major stars and key auxiliaries.
5. **Single-layer omission**: Outputs lossless 12-palace overlays across **Natal (本命) × Decadal (大限) × Yearly (流年)**, empty-palace `borrowedStars`, and `overlapHotspots` (`DOUBLE_JI`, `LU_JI_CLASH`).

The engine returns structured JSON; the agent never derives lunar dates, palaces
or star brightness itself.

## When to Use

Use this skill whenever a user requests a classical Chinese Ziwei Doushu (紫微斗数) natal, decadal, or yearly (2026/2027+) chart reading, or a Tianji Yangzhai (《天纪》阳宅) 64-hexagram bedroom/spatial layout lookup. Always compute the structured chart first via the deterministic TypeScript CLI instead of mentally deriving lunar dates, palaces, or star brightness.

Do not use it for Western astrology, BaZi-only readings, or general fortune
telling that the engine does not model.

## Prerequisites

- Node.js with npm, needed to install and build the CLI.
- Network access for the one-time clone of the pinned commit and for
  `npm install`. Both fetch from GitHub and the npm registry.
- The user's birth data: calendar date, hour, gender, and the years to project.
  Ask for anything missing instead of assuming it.

**Approval gate**: ask for explicit user approval before installing, and again
before any network fetch (`git clone`, `npm install`). Stop if the user
declines; the skill stays advisory and produces no chart.

## How It Works

### 1. Install the pinned CLI

Clone to a temporary review directory and check out the reviewed commit. Do not
track a moving branch.

```bash
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git
cd tianji-ziwei-skill
git checkout 4c5e774ba83ede1232d6d22ab702caf1b831a7c2
npm install && npm run build
```

Inspect the checkout before activating it. A pin provides reproducibility, not
proof of trust; upgrading requires a new review.

### 2. Compute before interpreting

Run `chart` or `yangzhai` first and treat the JSON output as the sole factual
authority.

```bash
# 3-layer Ziwei Doushu chart (triggers the 1990 China DST warning)
node dist/cli.js chart --date 1990-05-15 --hour 2 --gender male --year 2026,2027 --compact

# Tianji Yangzhai 64-hexagram lookup (Role=Upper Trigram, Direction=Lower Trigram)
node dist/cli.js yangzhai --role 二女 --direction 正南
```

### 3. Check `meta.calendarWarnings` first

- If `CHINA_DST_1986_1991` is present, notify the user that Mainland China
  observed DST on that date and confirm whether the birth time was wall-clock
  DST (subtract 1 hour if needed).
- If `EARLY_ZI_BOUNDARY` or `LATE_ZI_DAY_ROLLOVER` is present, confirm whether
  the time was 00:00–00:59 (`0`) or 23:00–23:59 (`12`).

Do not resolve either warning silently. If the user cannot confirm the birth
time, present the output as conditional on the ambiguous hour.

### 4. Synthesize in 3-layer order

Natal (`natal`, `borrowedStars`, `sihua`) → Decadal (`horoscopes[].decadal`) →
Yearly (`horoscopes[].yearly.palaces`, `overlapHotspots`).

### 5. Cross-reference spatial layout

When a bedroom direction is provided, map
`spatialZiweiCrossRef.earthlyBranches` from `yangzhai` back to the matching
earthly-branch palace in the Ziwei chart.

## Examples

```text
User request: "Read my 1990-05-15, 02:00, male chart for 2026."
Inputs: date, hour, gender, target year; CLI built from the pinned commit.
Expected result: an illustrative chart JSON whose meta.calendarWarnings
contains CHINA_DST_1986_1991, followed by a natal → decadal → yearly
reading that cites only stars, palaces and sihua present in that JSON.
```

```text
User request: "Which hexagram fits a bedroom where the role is 二女 facing 正南?"
Inputs: role and direction only.
Expected result: the illustrative yangzhai JSON record plus the mapped
earthly-branch palace, or a request for the direction if it is missing.
```

Both outputs above are illustrative shapes, not measured results.

## Limitations

- Only Ziwei Doushu charts and the Tianji Yangzhai 64-hexagram lookup are
  modelled. Western astrology, BaZi-only analysis and other systems are out of
  scope.
- The CLI reads a fixed brightness table and a fixed DST list. An unlisted
  historical timezone or a birth time the user cannot confirm stays ambiguous,
  and the reading must carry that caveat.
- Interpretation quality depends on the agent, not the engine. The engine
  cannot verify personal history, and the skill never presents structural
  signals as established facts.
- Readings are cultural and interpretive, not predictions of events. Say so
  when a user asks for certainty.

## Safety and side effects

Installation is the only state change: `npm install` writes `node_modules`, and
`npm run build` writes `dist/`. Both run code from the upstream package,
including lifecycle scripts, so review `package.json` first and get approval
before installing. Chart computation itself is local and read-only, and birth
data stays on the machine; nothing is sent to the companion website unless the
user opens it deliberately.

### Hard guardrails

- **Zero invented chart facts**: Every star, brightness label (`庙/旺/得/利/平/不/陷`), palace, and sihua (`禄/权/科/忌`) cited MUST exist verbatim in the CLI JSON output.
- **No fabricated personal history**: Frame prior-year structural signals as hypotheses for user verification rather than claimed facts.
- **No medical diagnosis or disease guarantees**: For health-related palaces (`疾厄宫`), discuss traditional lifestyle attention only; never diagnose illness or guarantee absence of disease, and advise consulting a licensed clinician for real symptoms.
- **Direct, contemporary answers**: Translate classical terminology into clear modern life contexts answering the user's concrete question.

## Sources and related skills

- Engine and CLI: [`xuejinwei97/tianji-ziwei-skill`](https://github.com/xuejinwei97/tianji-ziwei-skill), pinned at commit `4c5e774ba83ede1232d6d22ab702caf1b831a7c2`, MIT licensed. The bundled `LICENSE` is that commit's license text.
- Companion zero-login web reference:
  - Interactive App: https://tianji-ziwei-a26.pages.dev
  - 2027 Yearly Forecast Card: https://tianji-ziwei-a26.pages.dev/2027/
  - Tianji Yangzhai 64-Hexagram Self-Check: https://tianji-ziwei-a26.pages.dev/yangzhai/
  - Encyclopedia & `llms.txt`: https://tianji-ziwei-a26.pages.dev/baike/ · https://tianji-ziwei-a26.pages.dev/llms.txt
