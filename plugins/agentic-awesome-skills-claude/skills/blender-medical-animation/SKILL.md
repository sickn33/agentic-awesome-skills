---
name: blender-medical-animation
description: "Create educational 3D anatomy animations in Blender with Python, including exploded views, tracked labels, anatomical mesh checks and verified FFmpeg exports."
category: design
risk: critical
source: self
source_type: self
date_added: "2026-12-16"
author: sickn33
tags: [blender, anatomy, medical-animation, python, ffmpeg]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/2819eb0e7273bf8f72f8e6beef4b74c4d23faa8a/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3292. Code and third-party material have separate terms."
---

# Blender Medical Animation

## When to Use

Use this skill when a viewer needs to locate a structure in context, see what surrounds it and follow it into a close-up. For general keyframing use `blender-animation`. For camera technique alone use `blender-camera-cinematography`.

## Prerequisites

Identify the target, audience, delivery format and one fact the viewer should remember. Honor the requested scope. For a storyboard, stop at the shot plan. For a video, build the scene, inspect previews and finish the export.

Check Blender with its bundled Python, FFmpeg with libx264, ffprobe and available disk space. Work in a fresh project directory with separate preview and final frame folders. Record tool versions and render settings.

## Workflow

### 1. Verify the anatomy before moving anything

- Prefer an approved anatomical atlas or supplied model. For [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97), inspect the template archive and its notices. Locate the Blender library inside the package and append only required collections with automatic script execution disabled. Avoid installing the template just to read geometry.
- Record each asset's creator, URL, revision, file, license link, required credits, upstream sources such as BodyParts3D, and modifications. Check redistribution and share-alike terms separately for the scene and video. Withhold affected deliverables if rights are unclear.
- In Blender Python, enumerate mesh objects, collection paths, parents and world bounds. Map each anatomical term and side to verified objects. Compare front, side and posterior views with an independent atlas. Save a labeled reference still and the original world matrices.
- Check that the target and occluders move independently. If a single fused skull has no verified bone boundaries, switch to a whole-skull reveal with disclosure or obtain segmented geometry. Never infer sutures from loose mesh islands. Omit unverified nerves or labels and report the gap.

### 2. Choreograph a continuous reveal

Write a local build script using `bpy`. Save an editable scene and keep the original model untouched. Run reviewed code in a clean Blender process, for example `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P build.py`.

1. Group each moving anatomical unit under an empty while preserving world transforms. Keep a fixed reference for orientation. For an exploded view, key each group's offset from rest along the normalized vector from the assembly center to the group's world bounds center. Choose a manual outward direction for coincident centers. Adjust travel individually to clear neighbors and the camera path. Mark the separation as illustrative.
2. Animate a single camera rig around a focus empty. Move focus from the assembly to the target, ease the camera distance and keep its up direction stable. Inspect the motion curves for pauses or overshoot at beat boundaries. Maintain true relative scale until isolation.
3. Pick a visible surface landmark on the target and parent an anchor to it. On each evaluated frame project its world position with `bpy_extras.object_utils.world_to_camera_view`. For a top-left overlay use `(x * width, (1 - y) * height)`. Reject nonpositive depth and off-screen coordinates. Ray cast toward the landmark to check that the first visible surface belongs to the target. Hide the callout during occlusion.
4. Composite the leader and text in screen space. Reserve a margin for captions, clamp the text box inside it and keep the endpoint on the landmark. Check the full path at phone size. Verify every caption against a named anatomical reference.

### 3. Preview, render and verify

Render reduced-resolution stills at the start, every transition, maximum overlap and the end. Play a low-cost preview through the full move. Correct clipping, intersections, label drift, reversed sides and unreadable text. Recheck affected frames before committing to the full render.

Use Cycles with a verified GPU when available. Test one full-size frame and estimate time and storage. Report a CPU fallback and respect the user's compute budget. Set resolution to 100%, square pixels, PNG and a fresh output prefix such as `//frames/` relative to the saved scene. Render frames 1 through N inclusive, where N is duration times frame rate rounded to a whole frame. Check for missing, corrupt or stale frames before encoding.

For the example below, run from the project directory with files `0001.png` through `0510.png`. Adapt the rate, count and filename padding together for other briefs.

```sh
ffmpeg -v error -n -framerate 30 -start_number 1 -i frames/%04d.png -frames:v 510 -c:v libx264 -pix_fmt yuv420p -movflags +faststart anatomy.mp4
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration -of default=nw=1 anatomy.mp4
ffmpeg -v error -i anatomy.mp4 -f null -
```

Require H.264, 1080 × 1920, 30/1 fps, 510 decoded frames, 17 seconds and a clean decode for this example. Watch the encoded result for flicker and timing. Deliver the verified MP4, credits, caption sources and permitted project files with rebuild instructions. Identify any missing checks.

## Examples

> Make a 17-second portrait explainer that takes a student from the skull to the cerebellum. Use the licensed atlas in the project.

Illustrative shot plan at 30 fps. Use ivory bone, pink neural tissue and gold nerve accents against black with soft side light and a rim light. Explain the color key as a teaching aid.

| Frames | Action | Acceptance check |
| --- | --- | --- |
| 1–90 | Orbit the skull and upper cervical spine toward a rear oblique view. | The spine establishes orientation. |
| 91–180 | Separate mapped cranial bones to expose the brain and visible nerves. | No bone crosses the brain or lens. |
| 181–270 | Clear the foreground and dolly toward the cerebellum. | The leader appears only once its landmark is visible. |
| 271–360 | Fade surrounding structures while retaining the same camera trajectory. | The target stays registered as context disappears. |
| 361–510 | Slowly turn the isolated structure and hold the caption. | The viewer can read “Cerebellum — Helps coordinate movement and maintain balance.” |

Caption reference: [Johns Hopkins Medicine, Brain Anatomy and How the Brain Works](https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain).

> Show the inner ear using my single unsegmented temporal bone mesh.

If the inner ear is absent, return the verified exterior view and identify the missing geometry. Request a labeled inner-ear model before promising an internal fly-through.

## Limitations

An atlas may omit small structures or represent a single anatomical variant. Exploded views depict spatial relationships and cannot demonstrate physiological motion. Educational renders do not establish clinical accuracy or support diagnosis or surgical planning. Obtain qualified review for clinical teaching.

## Safety and side effects

Rendering writes scripts, scenes, images and video and consumes local resources. Keep writes inside the authorized project and avoid overwrites. Treat downloads as untrusted data. Fetch only approved public assets, which exposes the request to their host. Keep patient data and private files local. Require authorization for installations, paid rendering, external transfers or publication.

## Sources and related skills

Original workflow inspired by [DamianoNotes' anatomy animation example](https://x.com/DamianoNotes/status/2133140771033305378). No third-party meshes, template code or footage are bundled. See `blender-rendering` for render optimization.
