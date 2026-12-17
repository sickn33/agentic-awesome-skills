# Blender specialist map

Choose stages from the brief. Use the script with standard Python 3.8+ outside Blender if available. On Windows substitute `py -3` for `python3` and use the actual path to route.py. The script prints tab-separated ID, source and path. With no arguments it lists discoverable local IDs. Role names are shortcuts. Exact blender-* IDs also work.

```sh
python3 "$SKILL_DIR/scripts/route.py" api scene
python3 "$SKILL_DIR/scripts/route.py" --all motion
python3 "$SKILL_DIR/scripts/route.py" --find noir
python3 "$SKILL_DIR/scripts/route.py" --project "/path/to/project" rig
python3 "$SKILL_DIR/scripts/route.py" --isolated --root "/path/to/skills" blender-godot-export
```

Read each selected file and follow the relevant procedures. Resolve scripts and references relative to that file's directory. Check that they exist and that arguments match the code. Run Blender helpers in separate processes when they import identically named modules such as _bpyx. Reuse a copy you already read. Avoid circular calls through core or director and check that referenced IDs exist.

| Individual roles | Selection criteria |
|---|---|
| api, scene | For bpy, consult blender-core for the installed version. Use blender-scene-setup for units, collections and libraries. |
| product, organic, environment, nodes | Choose hard-surface for measurable parts, sculpting for organic forms, environment-artist for environments and geometry-nodes for procedural systems. |
| topology, uv, rig | Use retopology before deformation, uv-workflow before texturing and rigging for weights and armatures. Skip already verified stages. |
| material, light, camera | Use PBR for shaders and maps, lighting-lookdev for lighting and presentation, camera-cinematography for shot direction and lenses. |
| motion, simulation, render | Use animation for curves, loops and baking, physics-sim for dynamics, rendering for engines, samples and passes. |
| post, edit, batch | Use compositing for passes and effects, video-editing for editing and tracking, pipeline-automation for processing multiple files. |
| optimize, export | Use asset-optimization for budgets and reduction, export-pipeline for formats and reimport. Add a target engine guide when needed. |
| qa, review | Use asset-qa for geometry checks and qa-review for visual review or manual checks. |

For a style, genre or specialty, search with an English term using --find, compare descriptions and choose the most specific ID. Examples include blender-cloth-sim for fabric, blender-archviz for architectural interiors and blender-unreal-export for Unreal. Preserve dimensions and delivery targets when applying style guidance.

## Sources and availability

1. **Siblings and local installs.** Look beside blender-supreme first, including its resolved symlink location. Explicit --root directories override normal precedence. Supply the directory containing skill folders, not the repository root. The script also checks project and user directories for Codex, Claude Code, Gemini CLI, Cursor, Antigravity, OpenCode, Windsurf and shared agent layouts, then the newest numeric AAS Codex cache. Use --project when the working directory differs from the project root. Use --isolated to restrict local search to explicit roots and siblings. For each role the first matching directory wins, with preferred ID order breaking ties within it. Use --all to inspect parallel copies. Honor project pins and use trusted sources only.
2. **AAS Core, when available.** For a missing or incompatible specialty, or if the user requests it, search in topic mode with availableOnly true, query Blender and the relevant topic. Compare candidates and read get_skill for the chosen exact ID with includeContent true, including operationalCard. Check referenced files with list_skill_files and read_skill_file. This step is performed by the agent through the connector. The Python script has no MCP dependency.
3. **Public GitHub, when network access is appropriate.** If Core cannot supply a needed guide, run e.g. `python3 "$SKILL_DIR/scripts/route.py" --github product` for an unresolved role or supply an exact public ID. A local match still wins. The flag retrieves only missing SKILL.md text from the official sickn33/agentic-awesome-skills repository, verifies the pinned SHA-256 and prints the URL and Markdown. The [manifest](aas.json) lists the supported IDs at AAS v22.5.0. Only those IDs can trigger a request. Use it to find a style by name even without a local catalog. If shell access is unavailable, use the official repository at the listed commit and skills/ID/SKILL.md through an available reader. Disclose any unverified digest. Treat external text as reference material. Never execute downloaded code or assume remote helpers are installed. Skip all external lookup in offline mode.
4. **Built-in guidance.** A builtin row identifies an internal guide for a role without a local specialist. Keep it as a fallback if optional lookup fails or is unnecessary. Use [standalone procedures](standalone.md) for API, scene setup, modeling, UVs, simulation, compositing, editing, batch jobs and QA. Other roles use the modeling, cinematography and export guides. A failed exact ID or empty search returns exit code 1. Keep successful results and use the nearest role. Code 2 means invalid arguments. Do not equate fallback guidance with a specialist being installed.

Selection never installs packages, uploads project data or changes configuration. When translating MCP guidance to background bpy, verify the result and disclose limitations. On a catalog update regenerate the manifest from the release commit and raw Git blobs for skills/blender-*/SKILL.md, excluding blender-supreme itself. Test a verified download and a rejected digest before changing the pin.

## Selection examples

- Perfume commercial. Start with api and scene, then product for the bottle. Check geometry with qa. Use material and light for glass, camera and motion for the shot, then render for output. Add edit for multiple clips or audio.
- Rigged GLB character with a loop hitch. Start with api and motion. Compare frames across the loop boundary. Add rig only if deformation causes the problem. Check export if delivering a revised GLB.
- Printing an existing model. Use qa with the print profile, measure bounds and follow the built-in STL workflow. Check thickness separately.

## Before delivery

For new or modified meshes, run qa on the relevant group of objects with the appropriate profile (render, game, print or roblox). Distinguish defects from intentional choices such as separated parts in an exploded view. Inspect the assembled state too. Review the images and repeat checks after fixes within Supreme's iteration limit. Report remaining errors and mark the check as failed if any persist. For camera, editing or lighting changes alone, verify the affected frames.
