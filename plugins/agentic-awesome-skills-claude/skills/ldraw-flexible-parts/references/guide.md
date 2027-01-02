# ldraw-flexible-parts

## The working loop

1. **Pick the family and fittings.** Run `./ldraw-agent flex types` and `./ldraw-agent flex guide TYPE`. Define the delivered poses and what must be checked: a curve, a fixed-length item and a moving circuit have different acceptance conditions.
2. **Place the rigid hardware first:** mounts, shafts, retainers, plugs. Read local interfaces with `part PART` or `connectors MODEL --occurrence N`. Reserve the passage and end approaches before adding nearby bodywork.
3. **Write the route** for one route or interacting group, with the geometric limits you need.
4. **`review PLAN`:** checks constraints, synthesizes, measures, renders. Open the images.
5. **Repair the reported span or fitting**, then recheck nearby routes. If two corrections leave the same defect, change the passage, loop or hardware orientation. Keep the last accepted route; no broad random parameter searches.

## Hose between two fittings

An inline flex placement goes into the same `steps` arrays as rigid parts:

```json
{
  "id": "supply",
  "colour": 0,
  "flex": {
    "method": "TECHNIC_PNEUMATIC_HOSE_BEVELED",
    "from": {"part": "controls/pump", "port": "outlet", "lead": 22},
    "to": {"part": "controls/valve", "port": "inlet", "lead": 22},
    "checks": {"min_radius": 15, "tube_radius": 5, "min_separation": 10}
  }
}
```

- `part PART` lists hose fittings under `hose_nozzles` (or `flex_ports`). Measured names: pump `2797c01-f1` (`outlet`), valve `4694c01-f1` (`upper`, `inlet`, `lower`), extended cylinder `74981-f2` (`base`, `rod`). The other ~60 pneumatic parts have `nozzle-0`, `nozzle-1`… from LDCad metadata. Names are locations, not a verified circuit.
- Pneumatic routes always run with at least `min_radius` 15 and `min_separation` 10 LDU; a plan may raise them, never lower them. An endpoint without `lead` leaves its fitting straight for 22 LDU.
- Before synthesis: `flex.ports_face_away` when a fitting points away from the other end (the hose must loop); `flex.ports_too_close` when fittings are closer than two bend radii plus the leads.
- Endpoint directions point **out** of both fittings. Optional `via` points are in the containing section's frame: `[x,y,z]` or `{"at":[x,y,z],"direction":[dx,dy,dz],"up":[ux,uy,uz]}`; waypoint directions follow travel. Flat cables need deliberate roll (`up`).
- Use `feature` instead of `port` for an inspected library connector, or `at` + `outward` (part-local) for a measured interface without metadata. A generic pin is not a hose nozzle; nothing is inferred from appearance.
- Hoses are not routed automatically; these limits and warnings are the aids.

## Loop around mounted wheels

```json
{
  "id": "chain",
  "colour": 72,
  "flex": {"method": "TECHNIC_CHAIN_LINK", "wheels": ["drive-gear", "idler-gear"]}
}
```

- The wheels are existing rigid placements with their real rotations; routing copies are hidden, so each wheel appears once in the BOM. Do not append the first wheel to close the loop.
- Interleave `{"control":"INSIDE"}`, `OUTSIDE` or `CROSS` when a studied layout needs it. They affect routing only; they do not mount or align wheels.
- Wheel planes and controls are checked before synthesis. Inspect closure and engagement yourself: output order is not loop order, and there is no automatic closure certification.
- Supply shafts, bearings, spacers, retention and a supported return run.

## Choose the right kind of route

| Family | What to author and inspect |
|---|---|
| Pneumatic tubing | pump/valve/tee/cylinder ports, straight departures, useful slack, separated lanes; seat the end sleeves; branch only at fittings |
| Electrical leads | plugs, motors, batteries, junctions first; keep the flat cable's roll; leave connector and battery access |
| Optical fibres | correct distributor and end fittings, guide cross section, ordered fan-out |
| Flexible axles, Flex-System | rotating axle ends vs inner cable ends vs fixed outer guide supports; retention and travel space |
| Ribbed/corrugated hoses | broad curves, correct end seats; inspect ring gaps and intersections |
| String and rope | real anchors, sheaves, supported drum and hook; explicit slack; `STRING_BAND` uses wheel constraints |
| Minifigure chain | real end links, plausible span; one complete chain is one BOM item |
| Rubber bands, belts, moulded treads | coplanar mounted wheels, routing order, both loop runs; one posed item |
| Rigid chain/tread links | compatible wheel/link family, closure seam, pitch, engagement, return-run clearance; each link stays separate |
| Brick arcs | shape studies only; the straight BRICK_ARC fixture emits reflected bricks and fails rigid validation: do not bypass it |

Aliases and nicknames are resolved by the installed definitions, never guessed. A wheel in the band table is not compatible with every belt or chain: use a demonstrated family pair.

## Repair by diagnostic

| Diagnostic or symptom | Action |
|---|---|
| Unknown method, ignored part, insufficient markers | `flex guide TYPE`; move rigid context outside SYNTH; use recognized constraints and exact aliases |
| Hidden/source controls, synthesized input | restore the editable visible constraints |
| Nonfinite, scaled, sheared or reflected constraint | recreate a proper rotation from directions |
| Coincident markers | remove duplicates or shorten a lead that reaches the next waypoint |
| Backward tangent / hairpin | check the final endpoint sign; choose the other side of the obstacle or a wider return |
| Bend too tight | inspect the reported location; add space or change the approach (a midpoint can tighten it) |
| Ribbed hose gaps | use a broader curve; rings ~5.5 LDU apart open gaps once neighbours turn more than ~7° |
| Flat cable twists | keep deliberate roll/up, inspect plug orientation |
| Pair/self intersection | change lane or loop at the reported crossing |
| Wheel-plane mismatch | align effective wheel planes; rotate the complete mounted wheel |
| No tangent / warning despite exit 0 | inspect wheel order, spacing, controls and radii; LSynth warnings are failures here |
| Link gap, overlap, wrong engagement | verify wheel family and spacing; never stretch or mirror rigid links |
| Stale asset report | rebuild from the saved source |
| Material length changes between poses | add real slack or revise the layout |

## Review the affected assembly

```sh
./ldraw-agent review output/machine.plan.json --section chain-drive.ldr --no-render
./ldraw-agent review output/machine.plan.json --views home front back top
```

- Rigid parts resolve first; a rigid part cannot depend on generated flex geometry. Scoped reviews exclude parent/sibling interfaces: finish with the whole-model review.
- `validation.json` holds route measurements and interaction checks under `flex`; review copies constraints, MPDs and manifests into `flex/`. Inline hoses are compared across module instances; a tube radius also enables conservative obstacle candidates (boxes include holes: inspect, do not treat them as proven collisions).
- Start flex studies with `review --contacts none`: bounds, source checks, previews and BOM still run, but connectivity and clearance are not established. `physical_validity` stays `not_proven`.

## Standalone routes and assets

```sh
./ldraw-agent flex build examples/flex-basics/hose.ldr --output output/flex/hose.mpd
./ldraw-agent review output/flex/hose.mpd --contacts none
./ldraw-agent flex hose --start 0 0 0 --start-direction 1 0 0 \
  --end 160 0 0 --end-direction -1 0 0 --lead 22 --output output/lead.ldr
./ldraw-agent flex build output/lead.ldr --min-radius 15 --tube-radius 5 --report output/lead-check.json
```

- A raw hose source is visible `LS01.dat` markers inside `0 SYNTH BEGIN TECHNIC_PNEUMATIC_HOSE_BEVELED 4` … `0 SYNTH END`; each marker's local −Y points along the path. Keep the original constraints: synthesized output cannot reconstruct them.
- `flex build` checks the source, synthesizes, measures and only then publishes the MPD and `.manifest.json`; `--force` replaces output after passing checks, `--no-cache` reruns the engine, `--timeout` bounds synthesis. Failures leave the previous MPD intact.
- `flex check SOURCE` checks structure, rotations, markers, tangents and band planes; `--asset ASSET.mpd` measures the generated result (bend samples, segment turns, spacing, length). Add `--min-radius`, `--max-turn`, `--tube-radius`, `--min-separation`, `--length`, `--block N`, `--obstacles rigid.mpd`. Exit 0 = selected checks passed, 1 = a check failed, 2 = input/dependency failure. Read `coverage` and `diagnostics`, not just `checks_passed`.
- Declare constraint files in a plan instead: `"assets": [{"source": "hoses.ldr", "namespace": "my-hoses", "checks": {"min_radius": 15}}]`, then place `my-hoses.ldr`. `timeout` defaults to 90 s. Regenerate after moving endpoints relative to each other.
- Python helpers: `ldraw_tools.flex_authoring` (`Endpoint`, `Waypoint`, `hose`, `band`, `placement`, `document`; `Endpoint.on_part`, `Endpoint.from_feature`).
- Generated assets embed their geometry and need no LSynth to open. Never run `lsynth --install-parts` for this workflow.

## Worked references

| Example | What it teaches | Limits |
|---|---|---|
| `examples/flex-basics/` (`hose.ldr`, `band.ldr`, `chain.ldr`) | syntax, synthesis and BOM ownership | no frames; no stock length, tension or engagement |
| `examples/pneumatic-press/` | portal frame with pump `2797c01-f1`, valve `4694c01-f1`, extended cylinder `74981-f2` and three fitted hoses | pressure, circuit, stock length and loaded travel untested |
| `examples/retained-chain-drive/` | supported chain loop: side rails, bearing caps, shaft spacers/stops, hand crank | no running tension or wear test |
| `examples/workshop-machine/` | complete integration: trestles, bonded bench, chain module under a portal-mounted cylinder, pump/valve pads, three hoses | cargo transport and hose slack across travel untested |

The press's canonical source is `named.plan.json` (nozzle references and mounting contracts):

```sh
cp examples/pneumatic-press/named.plan.json output/press.plan.json
./ldraw-agent review output/press.plan.json --views home front back top
```

Its measured result: six end sleeves exactly coaxial on their nozzles; minimum bend radius 16.9 LDU (limit 15), no segment turn above 5.6°; tube-to-tube distance ≥ 11.2 LDU (limit 10). The valve's three nozzles sit 11–22 LDU apart, so its hoses leave side by side. Moving a fitting away from its supports fails its required joint even if the hose follows. A first attempt with ribbed hose broke visibly (36–56° between rings): check the bend radius on every route.

## Complete the rigid construction

A loop needs a carrier with bearings, spacers, retainers and a supported return run; a cable needs real end anchors; a hose needs matching fittings and accessible controls. Keep a clear assembly order and clearance for the delivered pose. For multiple poses, keep physical identities and lengths, regenerate each pose and inspect extremes: a sampled sequence of curves is not proof of one hose moving. If lengths, space or connections cannot be established, report the construction as unresolved; never drop requested features or relax checks to pass.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/flex.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/docs-agent-guides-flex.md)
- [docs/agent/reference/flex.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/docs-agent-reference-flex.md)
- [examples/flex-basics/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/examples-flex-basics-README.md)
- [examples/pneumatic-press/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/examples-pneumatic-press-README.md)
- [examples/retained-chain-drive/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/examples-retained-chain-drive-README.md)
- [examples/workshop-machine/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/references/examples-workshop-machine-README.md)
