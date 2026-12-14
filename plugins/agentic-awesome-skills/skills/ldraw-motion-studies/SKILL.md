---
name: "ldraw-motion-studies"
description: "Mechanism relations and the optional motion study: interface graphs, partitioning by rigidity, choosing inputs, gear and joint relations in the correct frame, technic trace, and the separate ldraw-mecha animation project."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic motion studies

## When to Use

Mechanism relations and the optional motion study: interface graphs, partitioning by rigidity, choosing inputs, gear and joint relations in the correct frame, technic trace, and the separate ldraw-mecha animation project, with the supported gear drive starter. Use only when a brief asks to show or verify motion; static mechanisms are checked by the build.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/motion-studies). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Mechanisms are normally built and checked in their delivered pose (see [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md)): place parts by ports, declare the section's `mechanism` contract and read `./ldraw-agent technic trace PLAN`. That is enough for a model that must be built correctly; it does not have to move. Use this skill only for the rarer study that must **show or verify motion**: an interface graph, gear and joint relations, and the separate `ldraw-mecha` project that animates them.

## Start

```sh
./ldraw-agent knowledge search 'worm drive support'
./ldraw-agent examples --family mechanism
```

Read the returned lesson and limits: a rack carriage can need a parent pinion, a gearbox cutaway can lack bearings. Pattern skills: [engines](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/SKILL.md), [transmissions](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md), [suspension-steering](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md), [lifts-and-linkages](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md).

**Static vs motion.** For a static construction, review pose, connections, supports, clearance and assembly sequence with the build checks and `technic trace`. Scope fixed-rigidity contracts to stationary supports; joint scope can test named moving-part mounts in one pose; do not require a complete mechanism to be rigid. When motion is requested, build the interface graph below, then use `ldraw-mecha` from that project's directory and current documentation. Rendered poses alone do not verify travel, engagement or strength.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Starter: supported gear drive · Find parts and inspect occupied interfaces · Partition by rigidity, then choose inputs
