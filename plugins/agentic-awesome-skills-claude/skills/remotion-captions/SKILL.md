---
name: remotion-captions
description: Transcribing, displaying and animating captions
version: 4.0.526
source_repo: remotion-dev/skills
source_type: official
source: remotion-dev
date_added: '2026-09-21'
risk: critical
license: NOASSERTION
license_source: "https://github.com/remotion-dev/skills/blob/bbb139d5ba3709b1ffeb27184e9579c681230a08/skills/remotion-captions/SKILL.md"
license_attribution: "The source is remotion-dev/skills. Upstream issue #31 requests license clarification. Verify redistribution rights for this guide and the bundled files separately from video creation rights."
---
## When to Use
- Use to turn a transcript into timed on-screen captions or adjust how caption groups appear across video frames.

All captions must be processed in JSON. The captions must use the [`Caption`](https://www.remotion.dev/docs/captions/caption.md) type which is the following:

```ts
import type { Caption } from "@remotion/captions";
```

This is the definition:

```ts
type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  pageBreakAfter?: boolean;
};
```

## Generating captions

To transcribe video and audio files to generate captions, load the [transcribe-captions.md](transcribe-captions.md) file for more instructions.

## Displaying captions

To display captions in your video, load the [display-captions.md](display-captions.md) file for more instructions.

## Importing captions

To import captions from a .srt file, load the [import-srt-captions.md](import-srt-captions.md) file for more instructions.


## Examples

> A caption stays visible over the next speaker's first word.

Compare transcript timestamps with composition frames at the actual frame rate. Check the frame before the handoff, the boundary frame and the next frame for overlap.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.
