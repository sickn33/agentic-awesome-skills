# ldraw-lifts-and-linkages

## Paddles, pawls and indexing

The Chiron stepper has a rocking paddle assembly, hinged left/right pawls, a ratchet, knob shafts and rotary catches. Packaging lessons:

- Each pawl pivot travels with the rocker, and the pawl then turns relative to that moving pivot. Keep the real pin joints and room for the return stroke.
- The saved demonstration keys `paddle` and `shift` independently: a paddle stroke alone leaves the ratchet stationary. The driving pawl sweeps about 69.3°, short of a 90° index; detent completion and rubber-band return are assumed with those parts static. An animated sequence is **not** evidence that the pawl advances the catch.
- Keep missing drive, return and detent relations explicit in your report. A directly accessible selector may be easier to adapt than this incompletely studied stepper. Gearbox selectors: [transmissions](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md).

## The surroundings are part of the construction

- A cutaway helps read pins and link lengths but removes obstacles and sometimes mounts. Compare it with the parent before deciding where a panel, beam, stop or neighbouring shaft can go.
- An MPD section boundary is not necessarily a physical assembly boundary: the Chiron's moving door mirrors sit outside its door FILE sections.
- For a new lift or hatch, list payload, links, pivots, fixed holders, actuator and surrounding frame. Inspect attachments that cross submodel boundaries, then check the whole dressed model.
- Keep the chosen pose and intended action readable without claiming the source's animation coverage applies to the new design. Motion studies proper: [motion-studies](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md).

## Source docs

Verbatim copies, for details not covered above:

- [docs/agent/guides/mechanism-patterns/lifts-and-linkages.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/lifts-and-linkages/references/docs-agent-guides-mechanism-patterns-lifts-and-linkages.md)

## Examples

Sketch a four-bar linkage with two fixed pivots. Compare both end positions for overlap and reach.
