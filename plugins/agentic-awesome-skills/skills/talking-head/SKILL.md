---
name: "talking-head"
description: "Create an AI talking head from the user's own photos plus a voice sample, or from a self-recorded video by extracting face frames and speech."
risk: "critical"
source: "https://github.com/iart-ai/talking-head-skills/blob/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/skills/talking-head/SKILL.md"
source_repo: "iart-ai/talking-head-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/talking-head-skills/blob/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/LICENSE"
---

# Talking-head films

## When to Use

Create an AI talking head from the user's own photos plus a voice sample, or from a self-recorded video by extracting face frames and speech. Use an authorized cloned or existing ElevenLabs voice and a new script to generate speaking shots with fal MiniMax H3, narration and editable motion graphics, then render an MP4. Use for AI avatars, presenter videos, personal explainers and scripted on-camera clips. For a recording that only needs graphics without generating new speech, use a recording-editing workflow instead.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/talking-head-skills/blob/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/skills/talking-head/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/talking-head-skills/tree/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/skills/talking-head). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn the user's script into a film in which the person appears for the lines that benefit from direct address, and graphics explain the rest. The person is footage in the film. A request for a full talking-head performance is also valid; respect that choice.

Work in the user's output directory. `<skill>` below means the folder containing this file. Dependencies live with the skill so it works when installed separately from the repository:

```bash
pnpm --dir <skill> install --frozen-lockfile
node <skill>/scripts/talking-head.mjs --help
```

Requires Node 22+, ffmpeg/ffprobe, `FAL_KEY` and `ELEVENLABS_API_KEY`. Read [the workflow reference](https://github.com/iart-ai/talking-head-skills/blob/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/skills/talking-head/references/workflow.md) for plan fields, commands, recovery and provider limits. Credentials belong in the local environment, never in a plan or output source code. Photos and reference speech are uploaded to fal; voice samples and text go to ElevenLabs.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Inputs and plan · Generate · Design the film
