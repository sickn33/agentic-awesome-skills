---
name: "generative-illustration"
description: "Animate an original illustration with procedural shapes and layered motion while keeping its composition legible."
risk: "critical"
source: "https://github.com/iart-ai/generative-illustration-skills/blob/0663e9c405ebb3d9f06bdfbe212ab977a096ddd5/skills/generative-illustration/SKILL.md"
source_repo: "iart-ai/generative-illustration-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/generative-illustration-skills/blob/0663e9c405ebb3d9f06bdfbe212ab977a096ddd5/LICENSE"
---

# Generative Illustration

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/generative-illustration-skills/blob/0663e9c405ebb3d9f06bdfbe212ab977a096ddd5/skills/generative-illustration/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/generative-illustration-skills/tree/0663e9c405ebb3d9f06bdfbe212ab977a096ddd5/skills/generative-illustration). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Make expressive, concept-driven pieces by combining **AI-generated illustration assets** with **code-driven motion**. This is the lane designers call 动态平面 / motion graphic design — built the agent-native way: an AI makes the visuals, code gives them life and meaning.

## When to use

- An animated illustration, a poetic / ambient "motion poem", a visual metaphor.
- A short brand or art piece where a beautiful illustrated scene moves *with intent*.
- Any "AI-made visuals + code motion" hybrid.
- **Not** for: data viz → use `chart-animation`; pure headline text → use `kinetic-typography`; 3D / GLSL / heavy particle systems → use `webgl-animation`.

## Setup / prerequisites

- **Rendering needs no API key** — Node + `playwright-core` (auto-fetches Chromium) + `ffmpeg`, all local and free. This covers the compose + animate + export core.
- **AI generation (assets + music) needs one API key.** The simplest path is a single **OpenRouter key** — set `OPENROUTER_API_KEY` — because one key covers all three generators this skill uses:
  - vectors → `recraft/recraft-v4.1-vector`
  - painterly textures → `google/gemini-2.5-flash-image`
  - music → `google/lyria-3-clip-preview` (audio needs `stream: true`)
- **Optional alternatives:** `REPLICATE_API_KEY` for cheaper Recraft (`recraft-ai/recraft-v4.1-svg`, ~$0.04 vs $0.08/image); a Google AI Studio `GEMINI_KEY` for Lyria direct.
- **Or bring your own assets/music** (hand-drawn, any AI tool) and skip generation entirely — the motion + craft core requires no key at all.

## The one rule that prevents 90% of failures

**Never try to animate one big AI-generated illustration. Generate many small *independent* elements and let code animate each as a whole unit.**

AI image/vector models output a **flat pile of ungrouped paths** — no `<g>`, no ids, no "this is the arm / these are the petals." You cannot rig a part inside it. Two failure modes follow:

- Treat the whole image as static and crossfade → **looks like a PowerPoint.**
- Auto-cluster the paths by proximity and wiggle each → **uncanny** (motion with no intent, everything wobbles).

> **The structure lives *between* assets, not inside one image.** Each element is its own clean file; code moves it whole. (This is how working motion-illustrators do it — design the pieces separately, then code organizes and presents them.)

## Pipeline

1. **Concept** — one metaphor, ruthless restraint.
2. **Generate each element separately** with AI, isolated on a plain background.
3. **Strip the background** → transparent sprite.
4. **Code the motion** — a deterministic seek-harness on a `<canvas>`; place + animate sprites + text + grain.
5. **Render** — frame-grab every frame → ffmpeg → MP4.
6. **Music** — generate a custom track (Lyria), mix it in.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

1 · Generating assets · 2 · The deterministic seek harness (the key to clean rendering) · 3 · Animating sprites
