---
name: unslop-dashboard
description: "Restyle existing dashboards and kanban boards with Fintrack components while preserving every metric, status, navigation item and action."
category: design
technologies: [html, css, figma, tailwindcss]
risk: critical
source: community
source_type: community
source_repo: yasirnoori/unslop-dashboard
upstream_commit: dfdefd48ee9116746b7d3be188c71133bb2d510d
author: Yasir Ahmad Noori
date_added: "2027-01-01"
license: MIT
license_source: https://github.com/yasirnoori/unslop-dashboard/blob/dfdefd48ee9116746b7d3be188c71133bb2d510d/LICENSE
---

# Unslop Dashboard

## When to Use

Use for a dashboard redesign from code, a screenshot or a Figma frame when the metrics are already defined. Compare the original with the result at desktop and mobile widths.

The look comes from a real design: the Fintrack budget board. White surfaces, hairline borders, almost no shadows, black text, one blue button, and color used only where it carries meaning.

## What to read

| File | When |
|---|---|
| `assets/unslop.css` | Always, before writing UI. Tokens and ready components. Copy it into the project, or translate it to the project's own system (Tailwind theme, CSS modules, Figma variables). |
| `references/components.md` | When building any component. Markup, sizes and the reason behind each one. |

## Step 1: Take inventory before touching anything

List every label, number, date, status, nav item, action and chart in the source. This list is the contract: the redesign has to contain all of it, with the same values.

This matters because redesigns quietly break data. A card gets the wrong title, a status flips from Cleared to Overdue, "3" becomes "1". People notice wrong data faster than they notice good spacing.

- Keep the numbers, names, dates and statuses exactly as given.
- Never invent metrics, trends, people or features to fill space. If a slot has no data, remove the slot.
- Flag duplicates and empty states for review. Keep them unless removal is approved.
- Also keep behavior: links, handlers, form fields, states, routes and test ids.

If the input is only a screenshot, write down what you can read and mark what you cannot. Do not guess unreadable text.

## Step 2: Name what is wrong

Look for these, and note which ones apply. They are the usual signs of a generated screen:

1. **Random gaps.** 33 px here, 17 px there, no shared scale.
2. **Everything in a box.** Buttons, inputs and stats all have the same border, so nothing leads.
3. **Weak numbers.** The key figure is barely bigger than its label.
4. **Same-weight color.** Every badge is loud, or the whole screen is one grey.
5. **Repeated or useless text.** Internal codes, the same date twice, labels that say what the value already says.
6. **Generic line icons**, all one color, with no link to meaning.
7. **Decorative charts.** Default line charts squeezed into small cards.
8. **Text that touches or overflows its card.**
9. **Too many actions** with equal weight.

## Step 3: Fix one layer at a time, in this order

The order matters. Color cannot save bad spacing, and good type looks wrong in a broken layout.

### 1. Space
- Use the scale: 4, 6, 8, 12, 16, 20, 24, 32.
- Things that belong together sit closer than things that do not: 6 inside a group, 12 between cards, 24 around the page.
- Give each card one idea. If a card holds two metrics, split it.
- Align the edges: page title, cards, tabs and board all start on the same line.

### 2. Color
- White cards on white. Structure comes from 1 px `--line` borders, not shadows.
- One primary button per screen, in blue. Other actions become plain text with an icon.
- The sidebar gets a very soft warm-to-cool tint, so the content area reads as the main surface.
- Status colors are soft fill plus darker text. Green = done, amber = waiting, red = problem, purple = on track.
- Black text for what people read, grey for what supports it. No third accent color without a meaning.
- If the product already has a brand color, use it in place of the blue and keep everything else.

### 3. Icons
- One set, one stroke: 18 px, 1.5 stroke, rounded ends. Hugeicons (free set) is the original; Lucide is a good substitute. Use the set the project already has if it is consistent.
- Grey by default, black when active.
- For the few most important places, use a 22 px filled color tile. Four at most in a sidebar. When everything is colored, nothing is.
- Every icon must say something about its label. If you cannot find a fitting one, leave it out.

### 4. Type
- Geist for the interface, Inter for small controls and pills. Both are free.
- The key number is 38 px, about 2.7 times its 14 px label. That jump creates the hierarchy.
- Sentence case. Uppercase only for the small 12 px category tag on a card.
- Use weight 500 for things you can click and 400 for descriptions. Save 600 for numbers and headings.
- Use `font-variant-numeric: tabular-nums` where numbers line up.

### 5. Charts and details
- Pick the smallest chart that answers the question:
  - activity over time → dot chart
  - one series with a peak → tick bars
  - part of a whole or progress → thick bar with a white marker
- Draw them from real values only. With no series in the source, show no chart.
- Use native progress elements or the existing chart library. Include a text equivalent with values and units. Treat labels as plain text.
- Color the part that matters and leave the rest grey.
- Finish with counts in small white chips, a keyboard hint in the search field if the shortcut exists, and every relevant source date.

## Safety and side effects

Implementation edits components, styles or Figma frames. For a critique, stay read-only. For an authorized redesign, preserve unrelated work and keep edits within the selected screen. Verify the diff before delivery.

## Step 4: Build

- Work in the user's stack and file. Restyle existing components instead of replacing the app.
- For plain HTML, link or inline `assets/unslop.css`.
- With Tailwind or a component library, map the tokens into the theme first, then restyle. Do not scatter hex codes in the markup.
- In Figma, create the tokens as variables and styles first, use auto layout, and work on a copy next to the original.
- Add hover, focus-visible and disabled states. Make it work down to 360 px: below 900 px the sidebar becomes a scrolling row (never just hide the navigation) and the board scrolls sideways.

## Step 5: Check before you deliver

Render it and look at it when you have a browser or screenshot tool. Then go through this list:

- [ ] Every item from the Step 1 inventory is there, with the same value
- [ ] No text is clipped, overlapping or wrapping by accident
- [ ] Every gap is on the scale
- [ ] One primary button is visible
- [ ] In a squint test the numbers come first
- [ ] Body text has at least 4.5:1 contrast. The tokens marked `aa` are for this
- [ ] Color is never the only sign of a status; the word is there too
- [ ] Keyboard focus is visible

## Step 6: Report

Keep it short:

1. The redesign itself.
2. Three to five lines of before → after, with the reason for each.
3. Anything removed, and anything in the source that looks like a mistake (duplicate menu items, dates that do not match). Point it out; do not silently fix the user's data.

## Limitations

It fits data-heavy product screens. For marketing pages, games, or a product with its own design system, follow Steps 1, 2 and 5 and use that product's style in place of these tokens.

The stylesheet includes global resets. Scope it to the dashboard or translate the tokens before integrating into an existing app. A screenshot cannot establish handlers or keyboard behavior. Report these as unverified until tested against the running product.

## Examples

> Restyle the payments board at 360 and 1280 px. Keep Rent, $1,250.00, Pending, Due Oct 1 and the Review action. No history is available.

Use an item card with a visible Pending pill (`pill wait`), the exact amount and due date, and the original Review control. Omit the trend chart. Tab to Review and check that it opens the same payment. Verify that horizontal board scrolling leaves navigation and account controls reachable.

Adapted from [Yasir Ahmad Noori's dashboard skill](https://github.com/yasirnoori/unslop-dashboard/tree/dfdefd48ee9116746b7d3be188c71133bb2d510d/unslop-dashboard). See [LICENSE](LICENSE).
