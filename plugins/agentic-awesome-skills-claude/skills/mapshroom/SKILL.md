---
name: mapshroom
description: "Plan and verify Mapshroom projection mapping from a photo, select masks or depth for the effect, and preview a shader before sending it to a paired workspace."
category: design
risk: critical
source: self
source_type: self
date_added: "2026-12-21"
author: sickn33
tags: [mapshroom, projection-mapping, glsl, mcp]
---

# Mapshroom

## When to Use

Use for Mapshroom requests involving a physical surface, including `$mapshroom` in Codex and `/mapshroom` in Claude Code. Start by identifying the target surface, desired motion and whether the user wants a preview or live output.

## Workflow

1. Prefer an existing photo taken close to the projector lens. If capture is requested, get permission for a single still through a separate local camera tool, disable audio and stop capture immediately. Leave the projector dark during capture. If unavailable, request a photo. Keep it private and record the crop origin, pixel size and rotation so every pass uses identical coordinates.
2. Choose inputs by testing what must change. A flat sign fading uniformly needs only its outline. Individually timed letters need a label per letter. A light sweeping across raised lettering needs relative depth. Combine the two for individually lit relief. Reuse valid assets. Prefer local masking for private scenes. Before hosted image editing, obtain approval for the specific crop, service and potential cost.
3. Overlay contours on the reference at native size. Inspect holes and narrow borders. Isolate each label and check for light leaking into its neighbors. Check grayscale depth against known foreground points and mask the background. Rebuild misaligned inputs instead of resizing them to hide drift.
4. Consult `get_mapshroom_context` and `get_shader_spec` when connected, or read the [shader specification](https://mapshroom.dev/mcp/shader-spec.md). Check the required header for sensitive prompt text before export. Obtain a safe replacement request if necessary. Implement the loop in `processColor`. Use one texture for a [Canvas preview](https://mapshroom.dev/mcp/canvas.md). For multiple inputs verify workspace slots and shared UVs or preview passes separately. Never pass a color palette as packed region data.
5. Compare the first and last frames for a visible jump. Deliver the preview, outline and used maps separately following [manual import](https://mapshroom.dev/mcp/fallback.md). A shader link omits textures. Only write to a workspace on request, confirm its identity, protect pairing codes and check the acknowledgement before reporting success.
6. For authorized live output, confirm the display and project a faint static outline first. Ask for physical confirmation of edge alignment before starting motion. Record any spill and repeat registration if the projector or object moves.

## Example

“Make the three drawer fronts glow in sequence, keeping the handles dark. Local preview only.”

Use three labels with holes for the handles. Preview each label alone, then stagger the fades over a six-second loop. At two seconds check that only the middle drawer lights up. Report any bleed, keep the photo local and leave the paired workspace untouched.

## Limitations

The [Mapshroom MCP guide](https://mapshroom.dev/mcp/) describes the product and connection options. MCP alone cannot select a display or authorize camera access. Estimated depth cannot calibrate a projector. If rendering or physical feedback is unavailable, state which checks remain unverified.
