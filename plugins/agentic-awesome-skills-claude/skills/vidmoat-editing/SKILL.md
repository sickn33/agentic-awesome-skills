---
name: vidmoat-editing
description: "Edit existing footage on a hosted Vidmoat timeline over MCP, adjust pacing, captions, motion and sound, then verify the saved edit against the brief."
category: media
risk: critical
source: https://github.com/fredabila/vidmoat-skill/tree/2438a95560e53212df3b9392bdaf3da5e2c971e3
source_type: community
source_repo: fredabila/vidmoat-skill
license: CC-BY-4.0
license_source: https://github.com/fredabila/vidmoat-skill/blob/2438a95560e53212df3b9392bdaf3da5e2c971e3/LICENSE
date_added: "2026-12-11"
author: fredabila
tags: [video-editing, video-editor, mcp, captions, pacing, motion, sound-design, vidmoat]
tools: [claude, codex, cursor, gemini]
---

# Editing Video with Vidmoat

## Overview

Vidmoat is a hosted AI video editor. Through its remote MCP server (`https://api.vidmoat.com/api/mcp`, Streamable HTTP, OAuth or Bearer API key) an agent can create projects, import media, edit a real multi-track timeline, preview rendered frames and render MP4s. A person can open the same project in the Vidmoat web editor and keep editing by hand.

This skill is about the craft of the edit, not the controls: the tool schemas describe what each command does, and this document describes how to turn a request into an edit that is paced, readable and checked. Adapted from the [Vidmoat editing skill](https://github.com/fredabila/vidmoat-skill) by Buzz Innovations Ltd under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The catalog version condenses the workflow and adds approval and verification guidance.

This entry contains no executable code and makes no network requests by itself.

## When to Use

- The user wants an agent to edit existing footage: trim, cut silences or bad takes, add captions or titles, adjust motion, mix audio, reframe for vertical or horizontal output, and render an MP4.
- The user wants a designed video assembled from media, text and audio on a timeline that stays editable in a web editor.
- Use a code-only renderer skill (for example `remotion`) when the user explicitly wants programmatic rendering in code instead of a hosted editor.

## Prerequisites

- A Vidmoat account connected through the remote MCP server. Ask the user before adding the server or starting OAuth sign-in. For Claude Code: `claude mcp add --transport http vidmoat https://api.vidmoat.com/api/mcp`.
- MCP test keys are free on every plan; live keys need the Studio plan ($49/mo) or above.
- Footage the user has the right to use. Confirm before uploading media or starting a render, and surface any credit cost the tools report before long renders.
- Setup docs: https://developer.vidmoat.com/developer/docs/mcp

## How It Works

### 1. Establish the brief

Turn the request into acceptance points: exact trims, content to keep, caption treatment, motion, sound and output format. Follow-ups such as "yes" or "more exciting" refine that brief; do not replace it with your own summary. Ask only for a consequential missing choice.

### 2. Inspect before editing

Read the project and its media before changing anything. Use transcripts with word timings, voice-activity segments and beat detection where available, so cuts land between words and on meaningful moments.

### 3. Edit in coherent batches

Group related edits, read every result and any dropped-field warning, then inspect the saved result before continuing. Do not replay a successful batch after a later failure, and do not repeat the same failed arguments unchanged. Treat layout lint warnings in context: fix real defects your edit introduced, not intentional or pre-existing notes.

Craft guidelines:

- **Pacing:** vary shot length by format (short-form vertical roughly 1.2 to 2.5 s median shots, talking-head with B-roll 3 to 6 s). Uniform rapid cuts feel like a metronome.
- **Opening:** in short form, open on the strongest frame; put a hook line on screen within about half a second.
- **Cuts:** cut on motion or on emphasis beats, never mid-word, and leave 150 to 300 ms of room around speech.
- **Text:** keep a title on screen at least `0.5 + words × 0.35` seconds, one idea per card, with short eased entrances and exits.
- **Captions:** keep speech captions readable and accurately timed; add expressive emphasis only where it helps.
- **Sound:** keep dialogue intelligible over music and avoid abrupt audio cuts.

### 4. Verify the result

Check the saved revision at the opening, key moments and the ending with preview frames. Check motion across time and audio with audio-capable evidence where available. A queued render is not a finished export; confirm the render status before reporting completion. If something could not be checked, say what is saved and what remains incomplete.

## Examples

```text
User request: Cut the silences from my talking-head clip, add readable captions, and export a vertical MP4.
Inputs: the clip (or an existing Vidmoat project), target format 9:16.
Expected result: a saved Vidmoat project with silences trimmed but speech left natural, timed captions, a 9:16 layout checked in preview frames, and a completed MP4 render. (Illustrative, not a measured test.)
```

## Limitations

- Requires a Vidmoat account, network access and the remote MCP server; there is no offline mode.
- Static preview frames do not verify continuous motion or audio on their own.
- Renders and some AI features use plan credits; long jobs can stop if credits run out.

## Safety and side effects

- Tool calls send editing instructions and selected media or project data to Vidmoat (`api.vidmoat.com`).
- Edits change the saved project, and renders create output files and may spend credits. Confirm before uploading media the user did not select and before paid or long renders.
- Credentials are handled by the MCP client (OAuth or API key). Do not read local credential files.
