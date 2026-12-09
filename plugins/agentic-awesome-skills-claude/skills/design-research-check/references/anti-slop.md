# Anti-slop rules

Read at step 7 (spec) and step 8 (proposals). Applies at every depth, including `quick` and `audit`: it costs no
research. Check them by eye, in the source and on
the render, before anyone sees it. The marks **[scan]** (visible in source) and **[render]** (visible on the page) say where to look.

Sources (read 2026-12-01): Paralect, "Signs of AI slop in design" (21 patterns); Kosta Canatselis, "Spot the Slop"
(HEY, 2026-07-23); yuki-uix, "I asked AI to fix my UI 20+ times" (DEV); UX Collective, "How to de-slopify your
designs"; Coding Nexus, "10 skills that kill AI slop" (Medium). The last two refused automated reading (HTTP 403);
their points that showed in search snippets are folded in (precise prompts over "fix it", rebuild a full site from a
system rather than patch it, design system first).

Motion, type and craft numbers (easing, durations, line height): `references/craft.md`.

## Colour
- No purple-to-blue gradients on backgrounds, buttons, headlines or accents. No gradient text. **[scan]**
- Dark pages: no glow behind the hero, no neon card edges, no faint background grid. **[scan]**
- One brand primary token. No three near-identical blues scattered through components. **[scan]**
- Name colours by meaning (`--color-action`, `--color-warning`), never by decoration (`--gradient-start`). **[scan]**
- A coloured side stripe on a card means status (error, warning, needs action), nothing else. **[scan]**
- Body text 4.5:1 or better. No light grey body copy. **[render]**

## Type
- Never Inter-plus-system as the only face. Pick one display face and one body face on purpose. Changing the font is
  the highest-leverage single fix. **[scan]**
- At most one emphasised headline word per page (the italic-serif-in-a-sans trick). **[scan]**
- No all-caps eyebrow label over every section. Keep one only where it carries information (issue number, date). **[scan]**
- Monospace only for code, table figures and copyable strings; never buttons, tags or labels. **[scan]**
- Digits, not words, for numbers in headings, buttons and steps ("3 steps", not "Three simple steps"). **[scan]**
- Font sizes come from the type-scale tokens, never hard-coded in a component. **[scan]**

## Copy
- Headlines start from a fact on the fact sheet and name a result for a specific person. No noun-stack category
  titles, no lines a rival could sign ("Scale without limits", "Your all-in-one platform"). **[scan]**
- Proof is real (name, role, source) or the section goes. No round-number stats, no "Sarah K." quotes. **[scan]**
- Data views have empty, loading and error states, errors in plain language, empty states that say what to do next.
- Machine-written cadence gives copy away even when every fact is real. Rewrite: "not just X, it's Y" and "it's not
  X, it's Y" frames; lists of three adjectives; a dash in every sentence; rhetorical questions as headlines; filler
  openers ("In today's world", "Whether you're"); inflated verbs (elevate, unlock, empower, supercharge, seamless,
  delve); and a closing line that restates the paragraph. Read the copy aloud: if no person would say it, cut it.

## Layout and shape
- Hierarchy from size, weight and position: the primary element is bigger, heavier, closer. Not every card has the
  same padding, height, radius and shadow (16px radius, 24px padding everywhere reads flat). Radius family of two
  or three steps tied to size, not one value on everything.
- Borders only on what must stand apart (a selected item, a form). Use spacing first. No boxes inside boxes.
- No NEW, BETA, AI or LIVE badges or pulsing dots without real state behind them. **[scan]**
- One icon set. No emoji as icons. **[scan]**
- No frosted glass over colour blobs; blur only where something floats over content it hides. **[scan]**
- Primary action visibly different from secondary. Main action in the first screen. **[render]**
- Progressive disclosure: remove any element the user has no action for; do not show every panel at once.

## Images
- At least one real product screenshot, photo of the work, place or team. No initials in coloured circles, grey logo
  boxes or empty image icons. **[scan]**
- No abstract shapes with labels as "explanations": show the real thing or write one sentence.
- A demo section shows one real task (screenshot, short video, GIF) with text as the caption.

## Motion
- No looping decorative motion (pulse, bounce, blink, marquee logo strip). Anything that moves can be paused. **[scan]**
- No fade-in on every block. One meaningful animation, under 300 ms for UI feedback, with `prefers-reduced-motion`. **[scan]**
- Motion goes to state feedback first (primary button, inputs), then at most one or two signature moments.
  3D and premium motion count as the signature, never as decoration.

## Process (how the agent works)
- Read `design-system.md` (or the run's spec tokens) before writing UI. Tokens carry a name and a usage note.
- Give precise instructions to yourself, not "make it better": name the element, the value and the reason.
- For a whole site that reads as slop, rebuild from the system; do not patch tell by tell.
- Critique before shipping: put the render beside the strongest reference and write what is weaker.
- Final three questions, answered in `verification.md`: does it feel like it came from somewhere, does it have a
  voice, would anyone notice if it disappeared? Make one element memorable and keep the rest quiet.
