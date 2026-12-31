# ldraw-lifts-and-linkages

## Paddles, pawls and indexing

The Chiron stepper has a rocking paddle, hinged left/right pawls, a ratchet, knob shafts and rotary catches.

- Each pawl pivot travels with the rocker, and the pawl turns relative to that moving pivot. Preserve the actual pin joints and room for the return stroke.
- The saved rig keys `paddle` and `shift` independently: a paddle stroke alone leaves the ratchet still. The driving pawl sweeps about 69.3°, short of a 90° index; detent completion and rubber-band return are assumed. An animation is not evidence that the pawl advances the catch.
- Study part roles and access; keep missing drive, return and detent relations explicit. A directly accessible selector may be easier to adapt than this incompletely studied stepper (gearbox selectors: [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md)).

## Mechanism surroundings are part of the construction

- A cutaway helps read pins and link lengths but removes obstacles and sometimes mounts. Compare it with the parent before deciding where a panel, beam, stop or neighbouring shaft can go.
- An MPD section boundary is not necessarily a physical assembly boundary: the source car's moving door mirrors sit outside its door sections.
- For a new lift or hatch, list payload, links, pivots, fixed holders, actuator and surrounding frame. Inspect attachments that cross submodel boundaries, then check the whole dressed model. Keep the chosen pose and intended action readable without claiming the source's animation coverage.

## Source docs

Verbatim copies, for details not covered above:

- [docs/agent/guides/mechanism-patterns/lifts-and-linkages.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/references/docs-agent-guides-mechanism-patterns-lifts-and-linkages.md)

## Examples

Sketch a four-bar linkage with two fixed pivots. Compare both end positions for overlap and reach.
