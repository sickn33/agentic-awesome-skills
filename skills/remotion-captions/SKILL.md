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
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1bf639b0d18d73a764cb12c5eb5e10ef02b1c04e/skills/remotion-captions/SKILL.md"
license_attribution: "Source lead: remotion-dev/skills. Locate the license or author grant covering this guide at the imported revision. Check bundled files separately."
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
