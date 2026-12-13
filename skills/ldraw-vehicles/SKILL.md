---
name: "ldraw-vehicles"
description: "Plan an LDraw vehicle around the wheelbase and body outline, then review the proportions and dedicated fittings."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Vehicles

## When to Use

Builds System vehicles (cars, trucks, vans, buses, boats, motorcycles) with SNOT bodywork: master layout (X across, -Z forward, Y=0 at the road), wheels first, scale and stance decisions, dedicated fittings (vehicle list, vehicle wheels, vehicle details, vehicle plan), inside-out build order, the mandatory silhouette pass that rounds blocky edges with SNOT curves, render-driven revision, plus the Ferrari F40 reference with five small body studies. Use when the subject is a car, truck, boat, motorcycle or other System vehicle (for a Technic chassis see the technic skill).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/vehicles). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build System road vehicles (cars, vans, trucks, buses), boats and motorcycles with SNOT bodywork: a master layout from the wheels outward, dedicated fittings, an inside-out build order and a render-driven revision, plus the Ferrari F40 reference. Shared principles are in [design-models](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md). A Technic chassis with steering and suspension belongs to [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md) and [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md).

## Start with a silhouette and the defining parts

Record era, purpose, character and viewing scale. Choose an arrangement (low bonnet/cabin/deck, cab-forward commercial body, separate cab/load bed…) and describe what distinguishes this vehicle from a generic wheeled box.

**Road vehicle frame:** X across, -Z forward, negative Y up, **Y=0 at the road**. Keep one master layout of tyre centres, axle stations, track, wheelbase, front/rear overhangs, body width, sill height, glazing base, roof height and cabin/bed boundaries. **Choose wheels before the chassis and bodywork**: the tyre envelope constrains everything around it. Boats use the interior hull floor as Y=0 (not the waterline); motorcycles use the measured frame axle spacing and tyre envelope.

| Decision | What to establish |
|---|---|
| Scale | Four-wide compact, six-wide town/display, eight-wide detailed, or a deliberate alternative; whether a real figure must fit |
| Stance | Track relative to body width, tyre diameter, ground clearance, wheelbase and overhang balance |
| Major masses | Bonnet length, windscreen rake, cabin position and height, rear deck or cargo volume |
| Surface language | A few related curves/slopes; deliberate transitions through nose, shoulders and tail |
| Identity | One strong front light/grille treatment and two supporting features |
| Palette | Body, roof, trim, chassis, metal, glass, head/tail lamps; keep broad surfaces quiet |

Use length/width, wheelbase/length and roof-height/length as comparisons to your subject, not pass/fail ratios: a bus, sports car and van should not share proportions. Decide early whether a cabin is display glazing or must hold seats, controls, a driver, headroom and access.

```sh
./ldraw-agent vehicle list
./ldraw-agent vehicle wheels
./ldraw-agent vehicle details
./ldraw-agent examples --family vehicle --details
./ldraw-agent design palettes heritage-racing
./ldraw-agent examples --family vehicle
./ldraw-agent vehicle plan grand-tourer --output output/tourer.plan.json
```

`vehicle plan` exports an ordinary version-1 plan plus `tourer.plan.brief.json`: an editable starting point, not a substitute for designing the requested vehicle. It does not scale parts or promise colour availability; change the brief and plan together. Older road recipes are retired from default retrieval.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choose dedicated parts before building substitutes · Build from the inside out · Ferrari F40: SNOT bodywork reference
