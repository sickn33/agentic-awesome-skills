# 5. Materials and photography

Analyze perspective, shadow direction, reflections and depth of field separately. Lock the camera and silhouette first. For a product shot, try a dark gray seamless background, an 85 mm lens and focus on the main detail. Add a large area light at 45° to the left, a fill opposite at half power and similar distance, and a rear rim light to define the outline. Switch lights on individually to trace unwanted reflections.

Use Principled BSDF for procedural materials. Use directional anisotropy for brushed metal, distinct roughness levels for matte plastic and rubber, readable reflections on glossy black, and transmission with physical thickness for glass. Vary roughness subtly with Noise and ColorRamp at the part's physical scale. Retain supplied maps where appropriate. Change one variable per test while keeping exposure and camera fixed.

For final stills, start with Cycles at 1920 × 1080 with denoising. Test GPU rendering on one frame. If unavailable, switch to CPU and revise the time estimate. Inspect edges, noise, highlights and ground contact.

# 6. Motion and short films

- **Turntable**. Center an Empty on the vertical axis of the base. Parent the product to it while preserving world transforms. Keep the camera and lights fixed. For eight seconds at 30 fps, export 240 frames. For a linear loop, key 0° at frame 1 and 360° at frame 241, then export frames 1–240. For a single rotation ending at rest, use frames 1 and 240 with eased tangents.
- **Assembly**. Start from the exploded view and reverse the disassembly sequence. Allow about 12 frames per part, slow down on approach, add slight overshoot only where physically plausible and end on the exact assembled transform. Push the camera in slowly. Check paths and intersections between key poses.
- **Short film**. For each shot specify the frame range, camera position, lens, action, pacing and continuity. With inclusive endpoints, count end − start + 1. A 30-second film at 24 fps needs 720 frames. Get shot list approval when required, then use one module per shot with shared assets.

Produce Eevee previews and play them to check motion, cuts and continuity. Test a representative frame in Cycles for materials and lighting. Before a long render, respect agreed approval checkpoints and estimate cost from observed timings. Render resumable numbered sequences, check for missing frames, then encode and reopen the video to verify duration, frame rate and audio where applicable.
