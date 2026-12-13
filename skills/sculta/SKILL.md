---
name: "sculta"
description: "Use Sculta to model, inspect and export a parametric 3D part, check watertight geometry and produce dimensioned previews."
risk: "critical"
source: "https://github.com/wrong-nebula/sculta/blob/e4962690a0464ec4183c9fb84c6055525f3aa78d/SKILL.md"
source_repo: "wrong-nebula/sculta"
source_type: "community"
date_added: "2026-12-13"
license: "GPL-3.0-or-later"
license_source: "https://github.com/wrong-nebula/sculta/blob/e4962690a0464ec4183c9fb84c6055525f3aa78d/LICENSE"
---

# Sculta — Headless 3D Modeling Skill

## When to Use

Use Sculta to model, inspect and export a parametric 3D part, check watertight geometry and produce dimensioned previews.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/wrong-nebula/sculta/blob/e4962690a0464ec4183c9fb84c6055525f3aa78d/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/wrong-nebula/sculta/tree/e4962690a0464ec4183c9fb84c6055525f3aa78d). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Sculta is a lightweight pure-Rust headless 3D modeling engine (~1.7 MB native / ~0.8 MB WASM) built for AI agents. It evaluates a compact declarative pipe language (`Sculta-Pipe`) into strict, watertight polyhedral solid geometry in ~5–17 ms with zero GPU required.

## Cross-engine goal planner

For a standalone CAD operation, use Sculta directly or define a Sculta product. For cross-engine work, request named outputs through `achieve`; a render can consume the Sculta mesh directly. [Goal planner guide](https://github.com/wrong-nebula/sculta/blob/main/examples/goal-planner/README.md)

## 1. Choose Your Interface

### Option A — MCP Server (preferred for iterative modeling)
Connect `sculta-mcp` (native binary) or `npx -y -p sculta-3d sculta-mcp` (zero-install WASM via npm):
```json
{
  "mcpServers": {
    "sculta": {
      "command": "npx",
      "args": ["-y", "-p", "sculta-3d", "sculta-mcp"]
    }
  }
}
```
Exposed tools (4 tools, 900 `o200k` tokens total, Native = WASM parity; optional `--log <path>` JSONL session journal):
- `eval` — Run transactional `Sculta-Pipe` code (`strict: true` auto-rolls back any non-manifold result) and return a delta-first spatial diff (`WT`, `NM`, `g`, `vol`, `bbox`, `size`, tags; collapses unchanged healthy parts on >2-part edits and reports `sync:` staleness when prior renders/exports are outdated). Pass `out: ["preview.png", "scene.glb"]` (plus `scene`, `size`, `view`) to build, render, and export in **1 turn**.
- `inspect` — Read scene invariants without mutating state, drill into one part (`part: "name"`), run deterministic craftsmanship lint + pairwise contact graph (`lint: true`), or load domain specs (`topic: "deform"|"curves"|"uv"|"remesh"|"scene"`).
- `tx` — Instant copy-on-write state control: `checkpoint`, `rollback`, `undo`, `reset`.
- `export` — Export to `.glb`, `.step`, `.3mf`, `.stl`, `.obj`, `.svg`, `.png` (~2.8 ms studio render), or `.blend` (via local Blender bridge); supports `paths: [...]` batching, `scene: true` multi-part export/render, and `view: "quad|front|back|right|left|top|iso"`.

### Option B — CLI (single-shot Unix pipes)
Use either the compiled native binary (`sculta`) or the cross-platform npm CLI (`npx -y sculta-3d`):
```bash
sculta spec                                       # Print ~485-token core language reference
sculta spec --topic deform                        # Load advanced topic: deform | curves | uv | remesh | scene
sculta spec --gbnf                                # Print GBNF grammar for constrained decoding
sculta lint --json script.sculta                   # Deterministic Layer A lint + contact graph

# Multi-part export/render: ALWAYS pass --scene to include ALL named parts!
# (Omitting --scene exports ONLY the last-modified part.)
# --out: .glb, .blend, .obj, .3mf, .stl, or .step
# --render: --view quad|front|back|right|left|top|iso
sculta eval --strict --critique --scene \
  --out scene.glb \
  --render preview.png \
  --draw blueprint.svg <<'EOF'
...Sculta-Pipe script...
EOF
```

---

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

2. Token-Efficient Modeling Workflow · 3. Sculta-Pipe Language Reference · 4. Verified Recipes
