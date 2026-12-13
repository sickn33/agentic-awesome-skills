---
name: "godogen-asset-gen"
description: "Generate assets for a game, a video or any other project: images, transparent sprites and animated GIF sprites (GPT-Image-2.6, batched at half price), textured GLB models, rigged humanoids with generated moves."
risk: "critical"
source: "https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/asset-gen/SKILL.md"
source_repo: "htdt/godogen"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/LICENSE.md"
---

# Asset Generator

## When to Use

Generate assets for a game, a video or any other project: images, transparent sprites and animated GIF sprites (GPT-Image-2.6, batched at half price), textured GLB models, rigged humanoids with generated moves and lip-synced speech, sound effects and voice lines (local and free with godogen_assets), 3D built in Blender, plus Grok sprite video, Tripo 3D, Gemini TTS voice acting and Lyria music. Use whenever a project needs generated art, 3D or audio.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/asset-gen/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/htdt/godogen/tree/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/asset-gen). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Treat any spending estimate as a proposal until approved.

`api.md`, `motion.md` and `scripts/` sit next to this file. Commands run from the project, so call the scripts by their full path. Missing tools: Setup, at the end.

## Where assets come from

Choose by asset type, then let the user's words decide: a budget, "free" or "local only", or "best quality".

- **Images.** GPT-Image-2.6 Sunburst (`api.md`) makes everything on screen: characters, sprites, animated sprites, backgrounds, key art, UI with text, and the reference images that 3D is built from. It is paid: 2.2¢ for a batched 1024x1024 at medium. Local `qwen-image` is free but only good for basic assets (flat textures, simple icons, placeholders); use it for everything only when the user asks for free or local, or when `OPENAI_API_KEY` isn't set.
- **3D.** Local first. `gen3d` turns a reference image into a textured GLB, and the humanoid tools rig and animate it. Blender builds what generation doesn't (below). Use Tripo (api.md) when godogen_assets isn't set up, or to rig a non-humanoid.
- **Audio.** Use local `stable-audio` and `qwen-tts` for sound effects and voice lines. The paid APIs cover music, a voice that acts many emotions, barks, two-speaker dialogue, and languages `qwen-tts` lacks.

When the brief says nothing about spending, propose paid images with an estimate for the whole set when you confirm the first paid call. The user can choose free local images instead. Without godogen_assets (its commands aren't on `PATH`, or answer `not installed`), 3D and audio come from the paid APIs too.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Local: godogenassets · Blender · Paid APIs
