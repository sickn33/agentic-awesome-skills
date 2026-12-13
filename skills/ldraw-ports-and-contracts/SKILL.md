---
name: "ldraw-ports-and-contracts"
description: "Define mechanical interfaces for Technic modules and verify their joint contracts during assembly."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic ports and contracts

## When to Use

Reference for measured Technic interfaces: naming intended connections, measured ports and real lengths, checking mechanisms in the built pose, joint and restraint contracts, the automatic Technic checks, and a by-role table of the most used Technic parts with their hole, grip and shaft ports. Use when looking up a Technic part's ports, writing a section's structure or mechanism contract, or interpreting a technic.* diagnostic in depth.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Reference for measured Technic interfaces: where ports come from, how seating is judged, how to write `structure` contracts, what the automatic checks cover, and the ports of the parts official sets use most. How to place by port and the check-code fixes are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md) skill.

## Structure contracts (inline, named)

Each placement has an `id`; `ram/cylinder` selects a part through its parent placement. Paths are relative to the containing section and use every parent ID; repeated placements use their expanded `id-0`, `id-1` names. Put the intent on the section:

```json
"structure": {
  "require_rigid": true,
  "required_joints": [
    {"between": ["pin", "left"]},
    {"between": ["pin", "right"]}
  ],
  "assembly": [{"connector": "pin", "before": ["right"]}]
}
```

| Field | Effect |
|---|---|
| `required_joints` | each named pair must actually connect |
| `assembly` | the connector must appear in an earlier STEP than the parts in `before` |
| `require_rigid` | one rigid structure; fails on a section with moving parts (`technic.mechanism_scope`) |
| `"scope": "joints"` | checks declared connections and seating of a mechanism's mounts in the delivered pose, without claiming the whole is rigid; keep `require_rigid` off |
| `retained_axles` | e.g. `["drive-axle"]`: both axial stops required; an engaged bush with a gap against its stack fails review |

- Neither scope verifies motion: use a `mechanism` contract for what should move.
- A path to a whole module does not identify one joint: select the actual mating part.
- Declare System body mounts individually; one successful attachment cannot satisfy a four-point mount.
- The restraint rule groups members joined by **two separated parallel pin axes**. One pin is a pivot; loops of single-pin joints get an unbraced-loop warning. It is conservative, not a rigidity solver: a valid diagonal truss may need manual review.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Where ports come from · Seating rules · Dimensions
