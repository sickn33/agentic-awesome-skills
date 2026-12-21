---
name: remotion-render
description: Export a Remotion video
version: 4.0.526
source_repo: remotion-dev/skills
source_type: official
source: remotion-dev
date_added: '2026-09-21'
risk: unknown
license: NOASSERTION
license_source: "https://github.com/remotion-dev/skills/blob/bbb139d5ba3709b1ffeb27184e9579c681230a08/skills/remotion-render/SKILL.md"
license_attribution: "The source is remotion-dev/skills. Upstream issue #31 requests license clarification. Verify redistribution rights for this guide and the bundled files separately from video creation rights."
---
## When to Use
- Use to export an existing Remotion composition to a video file. Check the composition ID, output path and encoding options first.

## General rendering strategy

Render a video using:

```
npx remotion render
```

Full list of options: https://www.remotion.dev/docs/cli/render.md

Render a still using:

```
npx remotion still
```

Full list of options: https://www.remotion.dev/docs/cli/still.md

## Transparent videos

See [Transparent videos](transparent-videos.md) for alpha-compatible codec/pixel-format settings. Confirm composition ID, frame range, output path and installed CLI version before rendering. Use a new output and inspect actual frames, duration, audio and alpha on a contrasting background; the command exiting successfully alone does not establish visual correctness.


## Examples

> Export the final composition at its existing frame rate without overwriting yesterday's file.

Identify the composition, inspect its duration and frame rate, and choose a new output path. After rendering, verify the encoded dimensions, duration and first and last frames.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.
