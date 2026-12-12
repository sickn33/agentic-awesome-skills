---
name: "suzhe-ui"
description: "Build restrained commerce and editorial web UIs with CJK/Latin tokens, one signature visual per page, device-tiered motion, and 16 rejected anti-patterns."
category: "frontend"
risk: "none"
source: "https://github.com/suzhe-ai/suzhe-ui"
source_repo: "suzhe-ai/suzhe-ui"
source_type: "community"
license: "Apache-2.0"
license_source: "https://github.com/suzhe-ai/suzhe-ui/blob/3ec71dac38d7d35eb5563e7cb427f0baafe7d551/LICENSE"
author: "SuZhe AI"
upstream_commit: "3ec71dac38d7d35eb5563e7cb427f0baafe7d551"
date_added: "2026-12-11"
tags: [frontend, ui-ux, design-systems, typography, cjk, motion, web-performance]
---

# Suzhe UI

> AAS adaptation of [suzhe-ai/suzhe-ui](https://github.com/suzhe-ai/suzhe-ui/tree/3ec71dac38d7d35eb5563e7cb427f0baafe7d551/skills/suzhe-ui) pinned to commit `3ec71dac38d7d35eb5563e7cb427f0baafe7d551`. Upstream Apache-2.0 `LICENSE` and `references/NOTICE.txt` are retained; `tokens.css` and `starter.html` are packaged as fenced code blocks in `references/tokens.md` and `references/starter-template.md` for text-only skill intake compatibility.

**Restrained skeleton. One signature visual. Fewer elements. Smooth on every device.**

## Overview

Suzhe UI is a zero-dependency web interface design method extracted from iterative production redesigns. Instead of stacking decorative effects or relying on external design libraries, it combines four constraints:

1. **A restrained, consistent skeleton** — two visual registers (Commerce and Editorial) sharing spacing, motion, and focus discipline.
2. **One signature visual per page** — derived from the product and task so pages remain recognizable rather than clones.
3. **Strict element reduction** — hide unavailable items, limit helper text to one sentence, and remove anything that does not earn its place.
4. **Device-tiered smoothness** — GPU-only (`transform`/`opacity`) transitions, at most one off-screen-paused loop per page, and degradation for weaker hardware.

Every rule is backed by concrete engineering pitfalls (`references/checklist.md`) and 16 rejected redesign attempts (`references/rejected.md`). Write page copy in the user's language; for Chinese/CJK pages, apply the CJK typography rules in §1.

## When to Use

- Building or redesigning web landing pages, digital stores, product pages, sign-in/sign-up screens, checkout or redemption flows, announcements, docs, or dashboards that need a calm, high-contrast, production-ready look.
- Bilingual or CJK + Latin web interfaces where system font stacks (`SF` / `PingFang` / `Inter` / `Noto Sans SC`) and distinct tracking rules (`0` for CJK, negative tracking for large Latin headings) matter.
- Cleaning up cluttered AI-generated UIs without adding heavy CSS frameworks or bundled commercial webfonts.
- **When another skill is more appropriate**: use `apple-design` for Apple HIG gesture/spring idioms, `atelier-ui` for Tailwind + Three.js/WebGL scene orchestration, or `anti-ui-slop` when you want external UIZZE screen-library references.

## Prerequisites

- Standard HTML/CSS/JS frontend workspace (no framework or third-party CSS package required).
- Optional local browser or headless preview tool when running the 390px mobile, keyboard-focus, and throttled-CPU checks in `references/checklist.md`.
- No external accounts, API keys, network calls, or paid services are required.

---

## 0. Page Type and Register

| Page type | Examples | Register | Guide |
|---|---|---|---|
| Brand / showcase | home, store, product, campaign | Commerce | §1–§4 |
| Identity moment | sign-in, sign-up, about, share card, brand statement | Editorial | `references/page-types.md` (D) |
| Formal | notices, terms, surveys, help & API docs | Docs | `references/page-types.md` (B) |
| Tool | mail, admin, console | Tool | `references/page-types.md` (C) |
| Flow | checkout, redeem, forms | Commerce | `references/page-types.md` (D) |

**One page, one register.** Showing off on a terms page looks unserious; reskinning a tool fixes nothing; a checkout dressed as a marketing page makes users nervous; a sign-in page in shop colours feels cold. Registers share spacing, motion, and focus rules.

## 1. Skeleton

Copy the stylesheet block from `references/tokens.md` into your project as `tokens.css` first; every value below is defined there.

### Commerce register (default)
- **Three backgrounds only**: white `#fff`, light grey `#f5f5f7`, black `#000`. **Adjacent sections must differ** — separate sections by background rather than borders or rules. Verify contrast programmatically (`references/checklist.md`).
- **Text is greyscale**: `#1d1d1f` primary, `#6e6e73` secondary, `#86868b` captions; on black use `#f5f5f7` and `#a1a1a6`. Never pure `#000` text.
- **One accent colour**: blue `#0071e3` only for primary buttons, links (`#0066cc`), and focus rings. One warm eyebrow colour (`#b64400`) may mark a label.
- **System font stack**: SF / PingFang on Apple devices (zero download), Inter + Noto Sans SC elsewhere. Headlines weight `600`; Latin headlines tighten tracking as they grow (`-0.015em` to `-0.03em`); **CJK tracking stays `0`**. Body `17px / 1.47`. Never bundle commercial fonts.
- **Two-tone headline**: first clause in ink states *what*; second clause in grey states *why*.
- **Pill buttons** (`border-radius: 980px`): one blue primary per section; secondary is an outline pill or a `"Learn more ›"` text link.
- **Cards depend on the ground**: white cards with a faint shadow on grey sections; grey cards without shadow on white sections. Radius `18px`, lift `3px` on hover.
- **Frosted glass only for elements floating above content**: nav, bottom purchase bar, toast — never static cards or sections.
- **Dimensions**: content max `1120px`, gutters `22px` (`20px` on phones); section padding `96/104px` (`64/72px` on phones). Hero height is viewport minus `~120px` so the next section's title peeks in; breakpoints at `734px` and `1068px`.
- **Third-party brand colour is accent-only**: eyebrow colour, one gradient word, a soft glow, or an app-icon tile — never a full-bleed brand fill inside a commerce page. Leave a `12px` white seam between coloured banners.

### Editorial register (identity moments)
Add `class="editorial"` to the page root:
- Warm black `#141413` by default, warm paper `#faf9f5` when the system is light; inline the background in `<head>` to prevent a first-frame white flash.
- **Serif display type** for the single main statement (weight `500`, `clamp(40px, 4.2vw, 62px)`, `text-wrap: balance`); keep all other copy in system sans. Subset the serif to the glyphs used on the page.
- **Ink buttons, not blue**: primary button inverts the text colour (black on paper, white on warm black), radius `10px`, `44px` tall.
- Thin `1px` borders, `24px` card radius, no heavy shadows, and at most one warm accent per page.

## 2. Signature Visual

A restrained skeleton alone reads as a generic clone. Every key page needs one original visual tied to the product and task:

- **Derive from product + task** (examples for inspiration only — never copy verbatim across sites):
  - sign-in: one brand sentence paired with a short real-product preview;
  - store hero: the product itself rendered cleanly or an interactive object that switches state;
  - redeem / long task: real-time progress drawn onto the brand mark (`references/motion-perf.md`);
  - docs: typography and spacing hierarchy act as the signature.
- **Never reuse a signature** on two different pages.
- **Texture comes from material and light**: brushed surface, subtle grain, layered shadows, crisp borders, and cursor-reactive speculars rather than flat cards.
- **Avoid**: oversized fog/glow fields, decorative horizon lines, and motion backgrounds unrelated to content.

## 3. Less (Content and Elements)

- **Hide unavailable items** instead of showing disabled greyed-out cards; hide empty groups entirely.
- **One-sentence help text**: state what to open and what to copy, with a clickable entry point. Skip unsolicited tutorial cards or filler FAQs unless a flow genuinely branches.
- **Result pages show only the result**; put legal rules in terms.
- **State positives** (`"includes X"`) rather than stacks of disclaimers.
- **Prefer one step over two**: let users choose directly instead of entering a mode first.

## 4. Timing and Motion Discipline

- **Hints appear only when needed**: show validation errors after submit next to the field; run bot checks silently until the main input is filled.
- **Long tasks show real stage progress** computed from wall-clock time so progress advances smoothly even when the tab is backgrounded.
- **Completion glows rather than explodes**; failure states the exact consequence and next step.
- **Motion marks state changes only**: default easing `cubic-bezier(.28,.11,.32,1)`, animate only `transform` and `opacity`. **At most one looping animation per page**, paused off-screen. Degrade heavy effects by device tier and honor `prefers-reduced-motion` (`references/motion-perf.md`).
- **Normal states carry no marker; only anomalies do** (no green dot for normal stock; amber dot only when low).

## 5. Multi-Page Consistency

- **Brand tokens are site-wide** (logo, font stack, focus colour, favicon); layouts, registers, and signatures vary by page type.
- **Keep logos monochrome on transparency** so they invert cleanly in dark mode — never wrap a logo inside a rounded white box.
- **Honor system theme by default** and persist manual toggles; do not bolt forced dark mode onto light-only pages.
- **Improve incrementally**: change one section at a time, preview locally, and verify with screenshots before replacing layouts users already trust.

## 6. Workflow

1. Choose the page type and register (§0).
2. Name the single signature visual in one sentence explaining how it connects to the task.
3. Map sections and verify adjacent backgrounds differ.
4. Copy `tokens.css` from `references/tokens.md` and build components using `references/components.md`.
5. Cut every element or sentence where removing it costs the user nothing.
6. Verify with `references/checklist.md`: no horizontal scroll at `390px`, neighbouring backgrounds differ in computed style, zero console errors, visible keyboard focus, and smooth frame timing on a throttled CPU.

## Examples

```text
User request: Redesign our checkout and redemption page so it feels calm, trustworthy, and works cleanly in both English and Simplified Chinese on mobile.
Inputs: Existing HTML/CSS page, brand mark SVG, product price & delivery copy.
Illustrative expected result (not a measured runtime test):
1. Select the Commerce register (§0) and copy tokens.css from references/tokens.md.
2. Alternate section grounds (#fff / #f5f5f7 / #000) with CJK letter-spacing fixed at 0 and tabular-nums on price figures.
3. Add one task-specific signature visual (stage progress bound to the brand mark during redemption) while removing greyed-out unavailable tiers and duplicate FAQ cards.
4. Validate against references/checklist.md at 390x844 (scrollWidth <= innerWidth, 44px tap targets, visible :focus-visible outline, 0 console errors).
```

## Limitations

- Does not bundle commercial webfonts (relies on system `SF`/`PingFang` and open `Inter`/`Noto Sans SC` stacks).
- Pure frontend design and CSS/HTML guidance — does not manage backend state, payment gateways, or framework-specific routing.
- Visual smoothness and layout integrity cannot be inferred from source inspection alone; the agent must verify at `390px`, keyboard Tab navigation, dark/light modes, and throttled CPU in a browser or explicitly report what was not tested.
- Brand identifiers listed in `references/NOTICE.txt` ("Suzhe AI", "苏哲", "苏哲AI", `suzhe.ai`, and its logo) are excluded from the Apache-2.0 trademark grant (Section 6) and must not be used to imply endorsement.

## Safety and side effects

- **Risk level (`none`)**: This skill provides declarative frontend design rules, CSS tokens, and HTML/JS verification checklists only.
- **Data & network boundaries**: Makes no external network requests, collects no credentials, and sends no data outside the local workspace.
- **File writes**: Only modifies frontend source files that the user explicitly asks the agent to create or redesign.

## References

| File | When to read |
|---|---|
| `references/tokens.md` | Always — design tokens and base styles for both registers (`tokens.css`) |
| `references/components.md` | Nav, hero, sections, cards, buttons, forms, modals, toasts, footer |
| `references/page-types.md` | Formal docs, tools/consoles, checkout flows, and identity pages |
| `references/motion-perf.md` | Motion timing, long-task progress, WebGL/particle budgets, device tiers |
| `references/rejected.md` | Before any redesign — 16 approaches that were rejected and why |
| `references/checklist.md` | Production engineering pitfalls and pre-ship verification checklist |
| `references/starter-template.md` | Starting a brand landing page from scratch (`starter.html`) |
| `references/NOTICE.txt` | Upstream Apache-2.0 copyright and trademark notice |

## Sources and related skills

- **Upstream repository**: [suzhe-ai/suzhe-ui](https://github.com/suzhe-ai/suzhe-ui) pinned at commit `3ec71dac38d7d35eb5563e7cb427f0baafe7d551` (maintained by [SuZhe AI Open Source](https://suzhe.ai/en/opensource)).
- **License**: Apache License 2.0 (retained verbatim in `LICENSE` and `references/NOTICE.txt`).
- **Related skills in this catalog**: `apple-design`, `atelier-ui`, `anti-ui-slop`, `frontend-design`.
