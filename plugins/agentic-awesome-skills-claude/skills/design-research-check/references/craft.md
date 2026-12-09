# Craft: the finish a senior designer adds without being asked

The checks catch what is broken. This file is what separates a correct page from a finished one: the details a
typesetter, an art director and a production designer fix before anyone else notices. Apply it while building the
proposals and the final page. You check it by
looking, with the squint test and the critique in `references/critique.md`.

## Typography

Check every proposal and the final page. Fix each major problem or justify it in `verification.md`.

| Rule | Value | CSS |
|---|---|---|
| Measure (body) | 45 to 75 characters, 65 ideal | `max-width: 65ch` on the text column, not the section |
| Body leading | 1.4 to 1.7, more for long lines and light text on dark | `line-height: 1.55` |
| Display leading | 0.9 to 1.15; tighter as size grows | `line-height: 0.95` at 80px and up |
| Display tracking | slightly negative as size grows | `letter-spacing: -0.02em` to `-0.045em` from 48px up |
| Small capitals and labels | tracked out | `letter-spacing: 0.06em; text-transform: uppercase` at 11 to 13px |
| Scale | first-screen display at least 3x body; each heading level at least 1.2x the next | a modular scale: 1.25 (text-led), 1.333 (balanced), 1.5 to 1.618 (editorial) |
| Headlines | no one-word last line | `text-wrap: balance` on h1 to h3 |
| Paragraphs | no runt on the last line | `text-wrap: pretty` on body text |
| Figures | tabular in tables, prices, stats and timers; old-style in running serif text | `font-variant-numeric: tabular-nums` / `oldstyle-nums` |
| Optical size | match the axis to the size when the font has one | `font-optical-sizing: auto` or `font-variation-settings: "opsz" 72` |
| Justified text | only with hyphenation and a long enough measure | `text-align: justify; hyphens: auto` |
| Hanging punctuation | quotes and bullets hang outside the text edge in large type | `hanging-punctuation: first` (Safari) or a negative `text-indent` |
| Trim | align a heading's cap height to the grid, not its line box | `text-box: trim-both cap alphabetic` where supported |
| Punctuation | curly quotes, apostrophes, en dash for ranges (8–12), em dash for breaks, × for dimensions, … for ellipsis | write the characters, not `"`, `--`, `x`, `...` |
| Families | two, three at most: one for display, one for text, one mono for data | |
| Weights | two or three per family; contrast by size before weight | |

Pairing: pair by contrast with a shared trait (a high-contrast serif with a grotesk of similar x-height; a geometric
display with a humanist text face). Never two faces that are almost the same. Name the role of each face in the spec.

## Grid and space

- Choose the grid from the content, not a framework default: **manuscript** (one column, books and long reads),
  **column** (editorial, 6 or 12), **modular** (columns and rows, Swiss posters, product indexes), **hierarchical**
  (one irregular layout per page, home pages and campaigns), **baseline** (everything sits on one 4 or 8px rhythm).
- Margins larger than gutters; gutters larger than the space between lines. The outer margin says "designed".
- One spacing scale (4 or 8 based) used everywhere. Space inside a group is smaller than space between groups.
- Text starts on one or two left edges per section. Count them: three or more reads as accidental.
- Break the grid once per page on purpose (a bleed, an overlap, an oversized word). Name it in the art-direction card.
- Optical alignment: round letters (O, C) and pointed ones (A, V) overhang the edge slightly; icons sit on the cap
  height of the label, not its line box; a play triangle sits right of centre.

## Colour

- Build colour by role: field, surface, ink, muted ink, line, one accent, semantic colours. Name roles, not hues.
- Proportion: roughly 60 field, 30 secondary, 10 accent. Look at the render: if the accent covers a fifth of the
  screen it is not an accent any more.
- Make the palette in OKLCH so steps are even: keep hue, step lightness. `oklch(62% 0.17 40)`.
- Neutrals take a little of the brand hue (a warm or cool grey), never pure grey next to a coloured photograph.
- Dark themes are not inverted light themes: surfaces step up in lightness, saturation drops, text is off-white.
- Contrast is not optional in any genre: 4.5:1 for text, 3:1 for large text and UI edges.

## Images: art direction

- **Shot list first.** Write what each image must show (the product, the hands, the place, the process) before
  searching for stand-ins. A picture chosen because it is pretty is a mood picture.
- **One ratio system.** Pick two or three ratios (for example 4:5 portrait, 3:2 landscape, 1:1 detail) and use only
  them. Mixed random ratios read as a template.
- **Crop with intent.** Subject on a third or deliberately centred; room in front of a face or gaze; crop through
  joints, never at them; tighter crops for detail, wider for context. Set `object-position` on the subject so the
  390px crop still shows it.
- **One light and one grade** across a page: the same time of day, temperature and contrast. Mixed stock photos with
  different light is the strongest "assembled" tell after layout.
- **Packshot discipline.** Products on a consistent backdrop, same angle and shadow, scaled to their real relative size.
- **Stand-ins are labelled.** A licensed stand-in is listed in `verification.md` as a stand-in to replace.

## Motion: choreography

- Motion has three layers only: an entrance, feedback (hover and press), at most one or two signature moments.
- Choreograph, don't sprinkle: things enter in reading order, staggered 40 to 80ms, from the direction they come from.
- Durations: feedback 100 to 200ms, small state 200 to 300ms, entrances 400 to 700ms, page-scale moments up to 1.2s.
- Ease out to enter (`cubic-bezier(0.23, 1, 0.32, 1)`), ease in-out to move on screen, linear only for progress.
- Every moving thing has a finished still state for reduced motion, no script and phones.
- In match mode, take the reference's measured timings, not these defaults.

## The production pass (last hour before showing anyone)

1. Favicon, page title, social image (`og:image` at 1200×630) and theme colour set.
2. Focus states visible and on-brand; hover states exist on everything clickable.
3. Empty, loading and error states designed for every data view.
4. No orphaned placeholder copy, lorem ipsum or `[X]`.
5. Images have width and height (no layout shift), modern formats, lazy below the fold.
6. Check type, accessibility and the squint test on the 1440 render, then run the critique.
