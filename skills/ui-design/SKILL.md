---
name: ui-design
description: Use when designing product screens, planning a UI kit or reviewing layouts, colour, type, accessibility and component states.
risk: critical
source: https://github.com/phuryn/product-engineering
source_repo: phuryn/product-engineering
source_type: official
license: MIT
license_source: https://github.com/phuryn/product-engineering/blob/8ebb50bb1b28dc9e8bc669199493e6020b808cc6/LICENSE.md
author: Pawel Huryn
upstream_commit: 4ab262f89183eb571e04ed7e46df9a743639fe8c
date_added: '2026-11-21'
category: design
---

# UI design

## Operational boundaries

Keep the scope, sandbox, credentials and approval settings supplied by the user or host. Obtain authorization before delegating, exposing project files to another provider, enabling connectors or hooks, using paid services or deploying. Use synthetic or redacted inputs for examples. Keep security reviews static and defensive, with findings and fixes grounded in source inspection.

## When to Use

Use for an app screen, mockup or design review. For example, compare the light and dark states of a dashboard using synthetic data and measure text contrast at phone and desktop widths.


**Load this skill for the whole of a product's look.** It holds the rules, which outside skill leads when, and how to judge the result. Reading only part of the method leaves already documented mistakes open to repetition.

For a copy-only change, check the words in the surrounding screen. Name what a control actually does, explain why an unavailable action is disabled and verify any claim about cost, access or saved data. Leave the visual system alone unless the wording causes a layout issue.

## What binds, in order

1. **Keep taste and changes to written rules with the owner.** Record choices in an authorized project document only. Put each visual question to them as specimens built in the product's real tokens, side by side, never described in words. `references/review.md` says how to sort a fix from an owner's call.
2. **Apply the method to every kit and every screen.** Read `references/method.md`. A mock, prototype or artifact of a screen is high fidelity too: read the method; where the product has a kit, load its CSS and compose it rather than imitate it (a new product's artifact keeps its values in tokens, and the design stage builds the kit); and check a screenshot against the method before the owner sees it. A product departs from a rule only by the owner's decision, recorded in its kit README with the reason.
3. **Keep the product's kit in three files and compose every screen from it.** Put them wherever the product keeps design, often a `design/` folder: `tokens.css`, every raw value (colour, type, space, radius, duration); `kit.css`, the primitives, built from tokens only; and the kit README, the product's own design document: its direction, palette, type, layout and button roles, each with its reason, and every departure from the method. With no provided design system, start the kit at the design stage, before the first app screen (an artifact before it keeps its values in tokens); maintain it and extend its primitives for each later need so buttons, fields and dialogs remain one set. Screens compose the kit; a screen never invents a style.
4. **Take collection suggestions only through the kit's tokens or primitives.** Record them in the kit README; read `references/collections.md`. Where a collection disagrees with the method, the method wins.

Use these local references. Work read-only for a review. For implementation, limit changes to the agreed project files and preserve existing design system decisions.

Check the tasks and tools the owner approved. Optional collections, reviewers and installers are separate decisions.

## Before any screen: the jobs map

**Map the user's jobs before drawing any screen, a builder's included.** Work out what people come to do, with one row per job: the job in the user's words → its screen → the screen's one question → its primary action. Put the map in the proposal artifact and every stage brief adding screens. A screen with no job is cut; a job with no screen is a gap.

- **The product's data rules stay out of the copy.** The brief lists them (how records are split, sampled, versioned or locked), and a screen shows each only as an outcome in plain words: "12 traces wait for your review", never the table or the method's own vocabulary.
- **Default to the familiar tool's structure when replacing one the owner knows.** Generalize that structure and justify every departure in the kit README.
- **The example data fills every screen.** Fill every tab too. Show empty states on purpose beside it, so a click-through never meets an empty screen.

Include the next step when a list is empty, the path from an item name to its detail view and a way to correct an earlier choice. Keep known headings visible during loading and distinguish loading, empty and failed states.

## Complete phase visual checks before its review series and owner preview

**The coordinator checks running screens briefly at the end of each stage.** Look at phone and desktop widths and both themes when two exist. The builder never substitutes for this exploratory look.

**Finish phase visual checks before its independent review series and owner preview.** The coordinator explores changed journeys and their affected shared surfaces. For routine edits, check the rendered screens at phone and desktop widths and in both themes when they exist. Check affected roles and states, accessibility, and any claims about data or payment against `references/screens.md`.

**Run the walkthrough, screenshot critique and scored audit for new or materially changed journeys and kit changes.** Run the rendered pass as part of that review. Repeat the full checks before releasing those changes and whenever the owner asks. Fix P0 and P1 findings. Open `references/review.md` when the full checks are due. The owner judges the look at the phase preview, which does not hold the next phase.

## Which collection leads, stage by stage

**Use the collection that fits the work, within the product's kit.** Open `references/collections.md` for direction, candidate choices, app screens, charts, pre-ship checks or published artifacts. Its matrix routes each task to a collection and includes checklists usable without installing third-party collections.

## The owner's standing preferences

**Record your preferences in the kit README or user-level agent instructions.** For one product, use the kit README with a pointer from the product's entry file. Leave global preferences to the owner. Use your own words and the date of each choice; edits to the installed pack vanish at its next update. The entries below are the author's worked examples: a taste call with its receipt and scope. Until you write your own, treat them as one owner's taste, not rules.

- **Weight doesn't mark state.** "Colors already say this. Two things saying the same it unnecessary in my opinion." (author preference, `2026-10-22`, rejecting "bold only on problems".)
  - Don't propose bold, size or weight as a second signal for what colour, shape and word already carry.
  - This is separate from the method's *state is form as well as text*. That rule exists so colour is never the only signal: it's accessibility, not emphasis, and it stays.
  - It covers bold that's already there, not only new proposals. "Same weight for every state" (author preference, `2026-10-22`, asked whether a down badge's word and a failed value should lose their bold): a problem's badge, value, row and name wear the weight of their healthy counterparts. A title stays bold because every title is, whatever state it describes.
- **Use 8 px corners on an app's buttons.** "8 px corners in the app" (author preference, `2026-10-22`, a monitoring product, shown its pill buttons beside 8 px ones).
  - Inside the app, buttons and segmented controls take a corner between an input's and a panel's, so a control reads as part of the form around it.
  - Tags stay pills everywhere, so inside the app a pill means a label, not something to press. The marketing site and public pages may keep pill buttons.
  - Start the next product's app this way. If its brand points elsewhere, show the owner both before choosing.
- **Calm and reassuring is the target for monitoring and status products.** Supabase is the reference the owner named. A healthy screen says so in its own colour, and nothing on it says *press* or *beware* louder than that.

Each rule's origin, the case that taught it, is in `receipts.md` beside this file; read it when a rule's edge is unclear.

## How you can tell it worked

Every screen answers a mapped job. Changed screens passed the rendered check. New or materially changed journeys and kit changes passed the walkthrough and critique, and their scored audit has no open P0 or P1. Check every raw style value against the tokens. Report owner approval only if explicitly received, with the widths actually reviewed.

## When something is learned

- **Record lessons true for any product in the product's feedback file.** Draft an upstream issue only when the owner requests one. For the session workflow, type `product-engineering-retro` (Codex: `product-engineering-retro`). Name the file the lesson belongs in:
  - a rule for the kit or for building screens goes in `method.md`;
  - a rule about what screens claim, or how they're checked, goes in `screens.md`;
  - a change to the review procedure goes in `review.md`.

  Give each its receipt: the date, and what happened, in a product named by kind, not by name. Hold it with a test where one can be written: a rule only in a report is gone by the next product.
- **Keep lessons true only for this product in its kit README.**
- **Record owner preferences in their own words.** Use an approved project document (§ The owner’s standing preferences).

## Where the method lives

Use these bundled references directly. Leave existing packs, project copies, settings and global agent instructions intact. Report conflicts with the active design system for the owner to resolve.

## Files

| File | Holds | Read when |
|---|---|---|
| `references/method.md` | the rules every kit and screen satisfies | writing or changing a kit; building any screen |
| `references/collections.md` | each design skill collection: what to take, what to keep out, its optional checklist | choosing or running a collection, or working without one |
| `references/screens.md` | what a screen may claim; what to verify visually | changing what a screen says; before a release |
| `references/review.md` | reviewing a built product's look with its owner | the owner judges the look; a release's visual pass |
| `scripts/color.py` | OKLCH lightness, chroma and hue, and WCAG contrast (standard library only) | any question about a colour: measure it, don't describe it |

## Limitations

The optional local helper requires Python 3.9+ and opaque three- or six-digit sRGB hex values. Composite translucent colours first. For example, `python3 scripts/color.py --pairs "#0e0e0e/#7a7a7a"` should fail AA normal text at about 4.49736 and pass large text. Contrast alone cannot establish accessibility.

Treat upstream examples as patterns. Validate scope and results against current project constraints, available tools and decisions recorded by the owner.

Adapted from [Pawel Huryn’s upstream skill](https://github.com/phuryn/product-engineering/tree/4ab262f89183eb571e04ed7e46df9a743639fe8c/app-stack/skills/ui-design).
