# Art direction (between the spec and the proposals)

A correct page is not a designed page. The checks catch defaults (purple gradients, emoji, three equal cards), but a
page can pass every check and still look like a clean template: a headline, a paragraph, two buttons and a grid of
boxes. What separates it from a case study on Behance is that a designer decided what the page is *about* and made
things for it. This step makes that decision explicit, one card per proposal, before any HTML is written.

Learned from the strongest references in live runs (bag-label systems, roaster identities, packaging case studies)
and from what was wrong with the proposals that preceded them: those proposals had good type and good spacing, and
nothing a person would remember.

## The card: `RUN/art-direction.md`, one `## A: <name>` section per proposal

Copy `templates/art-direction.md`. Every line is required. The gate checks that each proposal has a card, that every
field is filled, and that the card cites inspected references from the ledger.

- **Concept:** one sentence that says what the page is about, built from a fact on the fact sheet. Not adjectives.
  "Clean, modern and premium" is not a concept. "Every bag leaves on a docket: roast Tuesday, ship Wednesday" is.
  Test: could a competitor use the same sentence? Then it says nothing (the rival-name test, applied to the idea).
- **Anchor:** the one real, shipped reference this proposal is built to: a live site, a Mobbin or Behance shot of a
  real product. Measure its type
  scale, spacing, grid, image placement and motion, use them as the proposal's numbers, then compare the render with it
  side by side. The concept, words, photographs, colours and product stay the client's; the anchor's
  logo, artwork, photographs and copy are never taken. Three proposals take three different anchors. A proposal
  imagined from a list of devices, with no anchor, is what reads as AI-made.
- **Graphic device:** at least one thing *made* for this business, from its own world, drawn in the anchor's visual
  language: the product itself shot or rendered like a studio packshot, an origin list, a spec table, a map, a
  schedule. It must carry information, not decorate. Name the references it comes from.
- **Type:** a display face with a character that fits the concept, and a working face. Say the role of each. The
  largest text on the first screen is at least three times the body size; real scale contrast is the cheapest way
  to look designed. Never one default sans for everything.
- **Colour:** a dominant field, an ink and at most one or two accents, each with a reason taken from the subject
  (the stamp is red because rubber stamps are; each coffee gets the colour of its taste). Colour is assigned to
  meaning, not sprinkled.
- **Images:** what is pictured and where it comes from: the client's photographs, licensed stand-ins (listed as
  stand-ins to replace), or drawn graphics made for the proposal. Show the work, the product or the place, never a
  mood picture. A first screen with no picture and no large type is a template; the audit flags it
  (`flat-first-screen`).
- **Composition:** the grid, and the one place it is broken on purpose: an overlap, a bleed off the edge, a rotation,
  a word set larger than the column. One deliberate break reads as intent; several read as accidents.
- **Signature:** the single thing someone would screenshot and send to a friend. If there is none, the proposal is
  not finished.
- **Refs:** the inspected reference IDs this card draws on, at least three.
- **Critique:** written after the first render. Put the render beside the two or three strongest references and
  answer honestly: where is it weaker? (Flatter type? Less made? Emptier first screen? Busier?) Name what you
  changed. A card whose critique says "no changes" after the first render is almost always wrong.

## Three proposals, three ideas

The proposals differ in concept first: one built on the product (the label, the bag, the object), one on a fact
(the schedule, the place, the number), one on how people choose (taste, use, mood of the buyer). Then they differ in
type, colour and composition because the concept demands it. Three recolours of one layout fail the point of the
step.

## The craft layer comes from the anchor

The finish a designer adds without being asked (the hairline under the nav, the way a price sits beside a button, the
hover on a product tile, the pace of a reveal) is copied from the anchor and its relatives, measured, not invented.
Match the anchor's energy. A quiet anchor sets small type, few devices and one strong picture per screen; an expressive anchor (a 3D portfolio, an avant-garde or illustrated site) earns its scale, depth and drawn images. Measure which one you have; do not default to quiet.

These read as AI-made in a sample of agent proposals, and a page that uses any of them needs a reason in the card (the illustrative and collage genres in `styles.md` make drawn and cut-paper images their structure, and carry the reason):
- rubber stamps, badges with text on a circle path, perforated or torn ticket edges, rotated stickers;
- giant numerals (01, 02, 03) as section decoration; outline type for "the quiet word" in a stack;
- every picture in a circle or an arch; cartoon or cut-paper drawings standing in for the product;
- tracked uppercase mono eyebrow labels over every section; a marquee of adjectives or tasting notes;
- condensed capitals shouting the whole first screen when the anchor sets its headline quietly.

## What this step is not

- Not decoration for its own sake: every device carries information or the concept.
- Not effects: no shader backgrounds, glows, beams or particles to make a plain page look busy. Those are tells.
- Not invention of facts: a roast curve with made-up temperatures, a fake award or an invented number is still a lie
  when it is drawn beautifully.
- Not copying the anchor's identity: take its measurements, structure and motion; never its logo, artwork,
  photographs, words or product design.
