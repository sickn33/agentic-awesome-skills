# Components

Sizes are at 1x. Class names refer to `assets/unslop.css`. In another stack, keep the sizes and the logic and use the project's own names.

## Contents
Sidebar · Top bar · Page head · Stat card · Tabs · Board column · Item card · Status pill · Progress · Tables and forms · Sizes at a glance

## Sidebar
268 px wide, soft tint, no right border. Rows are 34 px with 2 px between them, icon 18, gap 8, label 15/500 in black.

- Active row: soft fill and a black icon. No colored bar at the side.
- Group labels: 14/500, sentence case, grey. Not small uppercase.
- Child items sit on a 1 px line, so the parent is clear without extra text.
- Counts are plain grey numbers at the right edge, not badges.
- Up to four color tiles for the main sections.
- Account card at the bottom: white, 10 px radius, slightly darker bottom border.

```html
<a class="nav" href="#" aria-current="page"><svg class="icon">…</svg>Dashboard</a>
<a class="nav" href="#"><span class="tile blue"><svg class="icon">…</svg></span>Savings</a>
```

## Top bar
56 px, breadcrumb on the left, search in the middle right, then plain actions, then one blue button. Search is a filled field with no border, so it does not compete with the button. Secondary actions are icon + text with no box.

## Page head
Title 18/600 with one 14 px line below. The title is small on purpose: the stat numbers are the loudest thing on the page.

## Stat card
Radius 16, padding 20, height about 182. From top to bottom:

1. Small colored icon + label (14, grey). At the right, one thing only: a change chip, a menu, or a link arrow.
2. Number, 38/600.
3. One supporting line, 14, grey. Only the change itself is colored.
4. A chart on the bottom edge, about 38 px high. If it covers a different period than the number, say so in a 12 px `.stat-note` above it.

One metric per card. If the source card has five numbers, keep the main one here and move the others to where they belong.

```html
<section class="stat">
  <div class="stat-top"><svg class="icon" style="color:var(--orange)">…</svg>Balance overview
    <span class="delta"><i>↑</i>8.2%</span></div>
  <div class="stat-num">$24,580</div>
  <div class="stat-sub">Total balance</div>
  <div class="stat-chart" data-chart></div>
</section>
```

## Tabs
A 68 px band with a line above and below. Section name at 17/500, then tabs with icons. The active tab is a soft grey block, not an underline. Filters sit at the right as 38 px outlined boxes.

## Board column
Fill `--column`, radius 12, padding 6, gap 6, no border. Head: icon, name at 13/600, count in a white chip, menu at the right. The light fill groups the cards, so they need no shadow.

## Item card
Radius 10 and a 1 px line. Reading order:

1. **Category tag** left (icon + 12 px uppercase), **status pill** right.
2. **Title**, 15/400, grey.
3. **Amount**, 20/600, black. The number wins over the name because people scan for it.
4. A line, then **date** left in black and **note** right in grey, at 11.5.

IDs: if people look items up by them (orders, shipments, tickets), keep the ID small and grey at the right of the title: `<h3>Oak & Pine <small>SHP-2038</small></h3>`. Keep all source IDs unless the user approves removal. Label distinct events separately even when dates coincide, such as Due Oct 1 and Paid Oct 1. Flag possible duplicates for review.

```html
<article class="card">
  <div class="card-top"><span class="tag"><svg class="icon icon-sm">…</svg>Housing</span><span class="pill ok">Paid</span></div>
  <h3>Rent</h3><p class="amount">$1,250.00</p>
  <div class="card-foot"><span><svg class="icon">…</svg>Due Oct 1</span><span>Paid Oct 1</span></div>
</article>
```

## Status pill
Radius 4, not fully round, which reads as a label and not a button. Text 11/500 on a soft fill.

| Meaning | Class | Examples |
|---|---|---|
| Finished, good | `ok` | Paid, Cleared, Delivered |
| Waiting, attention soon | `wait` | Pending, In progress |
| Problem | `bad` | Overdue, Failed |
| Moving as planned | `track` | On track |

Same word, same color, everywhere.

## Progress
Thin (5 px) on cards, thick (15 px) on stat cards. A small white marker at the start makes it look like a control and not a default bar. Write the value as text too.

## Tables and forms
These are not in the original design. Follow the same logic:

- **Table:** no outer shadow, 1 px row lines, 44 px rows, header 12/500 grey, main column 14/500 black, numbers right-aligned with tabular figures, status as a pill.
- **Input:** 38 px, 1 px line, radius 8, label 14/500 above, help text 12 grey below. Error is a red border and a sentence that says how to fix it.
- **Empty state:** one icon, one sentence, one action. No illustration.

## Sizes at a glance

| Item | Size / weight |
|---|---|
| Key number | 38 / 600 |
| Card amount | 20 / 600 |
| Page title | 18 / 600 |
| Section title | 17 / 500 |
| Nav, card title | 15 / 500, 15 / 400 |
| Labels, tabs, body | 14 / 400 to 500 |
| Column title | 13 / 600 |
| Controls | 12.5 / 500 (Inter) |
| Tag | 12 / 500 uppercase |
| Pill, footer | 11 to 11.5 |

| Radius | Used on |
|---|---|
| 16 | stat cards |
| 12 | board columns |
| 10 | item cards, account card |
| 8 | filter boxes, inputs |
| 6 | buttons, nav, tabs, tiles |
| 4 | pills, key hints |
