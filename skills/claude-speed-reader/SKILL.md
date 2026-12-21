---
name: claude-speed-reader
description: "-Speed read Claude's responses at 600+ WPM using RSVP with Spritz-style ORP highlighting"
risk: safe
source: "https://github.com/SeanZoR/claude-speed-reader"
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/dde0467e420523ac7225ebe25a85f95ee5f88d8a/skills/claude-speed-reader/SKILL.md"
license_attribution: "Source lead: seanzor/claude-speed-reader. Verify the exact source revision and terms for this guide. The project license alone does not establish a match."
---

# Claude Speed Reader

## Overview

-Speed read Claude's responses at 600+ WPM using RSVP with Spritz-style ORP highlighting

## When to Use This Skill

Use when the user wants an RSVP reader for an existing response or supplied text and a compatible upstream reader is available.

## Instructions

This AAS entrypoint is a guide to the upstream reader, not the bundled reader itself.
Verify an installed, reviewed upstream copy before invoking its command. In Claude
Code, upstream documents `/speed` for the last response and `/speed "text"` for
custom text. Other hosts may not implement that slash command.

1. Confirm the text the user wants displayed; exclude sensitive response history
   from external tools unless sharing is authorized.
2. Use the reader's adjustable speed and pause controls; start at a comfortable rate.
3. Check that the actual reader opens and displays the intended text. Do not claim
   it ran merely because the command was printed.

RSVP presentation rate is not proof of comprehension. This skill does not guarantee
600 WPM reading ability and does not install browser assets automatically.

For a local fallback, ask for a target words-per-minute rate and divide 60,000 by that rate to compute the interval in milliseconds. Prepare a local viewer with adjustable speed, pause, restart and keyboard access. Render supplied words as text (for example via `textContent`) without inserting user text into an HTML or script template. Test play, pause and restart with a short sample before opening or delivering the viewer. Keep the original text available for reference.

## Example

**User request:**

> Use @claude-speed-reader for this task: -Speed read Claude's responses at 600+ WPM using RSVP with Spritz-style ORP highlighting.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
