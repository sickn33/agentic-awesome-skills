---
name: story-short-video-pipeline
description: "End-to-end serialized story short-video pipeline: topic ledger, script, scene images, image-to-video, narration, subtitles, publishing."
category: media
technologies: [image-generation, video-generation, text-to-speech, subtitles, short-video, youtube]
risk: critical
source: https://github.com/lhxzw777-hue/story-short-video-pipeline/blob/277db72f32498faccc0a75616b28298fee5ddf37/SKILL.md
upstream_commit: 277db72f32498faccc0a75616b28298fee5ddf37
license_source: https://github.com/lhxzw777-hue/story-short-video-pipeline/blob/277db72f32498faccc0a75616b28298fee5ddf37/LICENSE
source_repo: lhxzw777-hue/story-short-video-pipeline
source_type: community
date_added: "2027-01-01"
author: lhxzw777-hue
tags: [short-video, storytelling, serialized-content, image-to-video, narration, publishing]
license: MIT
---

# Story Short Video Pipeline

## Overview

End-to-end workflow for turning one story per episode into a publishable vertical short video: topic selection with an anti-repeat ledger, nine-part script, per-scene images, image-to-video clips with face-drift checks, assembly, fixed-voice narration with full transcription verification, aligned subtitles, and publishing verified on the public page. Built for serialized character/story channels on a fixed cadence.

Before sending scripts, images, voice samples or recordings to an external generator, identify the provider, data, rights, retention and cost. Obtain approval for that transfer and spend. Keep credentials private. Stage versioned files locally. The user performs uploads, scheduling, publication and changes to existing releases. Treat the publishing steps below as a checklist for that handoff.

## When to Use

- Launching or running a serialized story short-video channel (character stories, history stories, bedtime stories).
- Upgrading an image-plus-narration format into animated video without losing character consistency.
- Producing daily or multi-episode-per-day short videos without dropping quality checks.
- Diagnosing repeats, face drift, garbled narration, or weak completion rates in an existing series.

## Prerequisites

- Approved series plan: audience, length tier, cadence, title formula, art style, destination platforms.
- Image, video, and text-to-speech generation routes whose login state and remaining quota are verified before production.
- A character sheet (face, hairstyle, clothing, props, palette) and a topic ledger of episodes already covered.
- The owner's own publishing accounts, verified to belong to the signed-in account.

## How It Works

An end-to-end workflow for turning one story per episode into a publishable vertical short video: topic → script → scene images → generated video clips → assembly → narration → subtitles → publishing. It is built for serialized character/story channels that publish on a fixed cadence and cannot afford repeats, face drift, or silent quality drops when volume goes up.

### 0. Preflight before every production run

- Verify login state and remaining quota/credits for every generation service you will use (image, video, text-to-speech) before starting. Expired premium tiers, exhausted character quotas, and stale sessions are the most common mid-episode blockers; discover them at minute zero, not after the script is written.
- Confirm the destination account is the intended one and that uploads/publishing are not rate-limited or awaiting verification.
- Batch any step that needs the account owner (QR scan, SMS code, approval tap) into one request covering all queued episodes, instead of interrupting once per episode.
- Set a failure budget up front: how many retries per asset, and what the fallback is when retries run out (simpler prompt, static image with camera move, different scene). Never retry indefinitely and burn quota.

### 1. Topic selection

- Pick one character or one event per episode, with a clear conflict or emotional hook in the first seconds.
- Keep a topic ledger of everything already covered, including episodes published before any revival or rebrand. Check each new topic — and the closing preview of the previous episode — against the ledger before writing.
- End every episode previewing the next topic, forming a preview chain so the series always knows what comes next and viewers have a reason to return.
- Title formula: `Title/epithet + Name: Hook` — the hook states the tension or the emotional payoff, not just the subject. Keep the formula fixed across the series so the channel reads as one recognizable shelf.
- When a repeat turns up in the ledger, present it as a choice with a prepared alternative; retelling an old topic in a new format may be intentional.

### 2. Script

- Nine-part structure: hook opening → name/title introduction → background and appearance → character story → highlight deeds → emotional thread → fate turning point → reflective closing line → preview of next episode plus sign-off.
- Length tiers: a 60–90 second cut for vertical short-video feeds, and an 8–12 minute full version when the platform rewards watch time. Decide the tier before writing; do not write long and hope to trim later.
- Split the script into scenes as you write. Each scene maps to exactly one image and one video clip, so narration, visuals, and subtitles stay aligned by construction.
- Write narration-friendly text: short sentences, no parentheticals, numbers and names spelled the way they should be read aloud.

### 3. Scene images

- Generate one image per scene at 1080×1920 (9:16) for vertical feeds; keep a horizontal variant only if a destination actually needs it.
- Lock a character sheet first: face, hairstyle, clothing, signature props, color palette. Reference it in every scene prompt.
- Check every image individually for character consistency — clothing, hairstyle, props, art style. Regenerate any image that drifts; do not ship a set where the protagonist changes outfit between scenes.
- Keep one art style for the whole series (for example ink-wash realism, manga watercolor, or photo style). Switching styles mid-series breaks channel identity.

### 4. Image-to-video clips

- Animate each scene image into a 5–10 second clip. The generation prompt must state, explicitly:
  - keep the character's face, hairstyle, and clothing unchanged;
  - small, natural motion only (blink, slight head turn, cloth or hair movement, subtle gesture);
  - camera movement and direction (slow push-in, pan left/right, tilt up/down, static);
  - no new characters, no text, no watermark.
- Review every clip frame by frame at the start, middle, and end. Discard and regenerate clips with face morphing, clothing jumps, extra fingers/limbs, or background warping. A still image with a slow camera move beats a broken animation.
- Respect the retry budget from preflight. If a scene keeps failing, simplify the motion or fall back to the still image rather than spending the episode's quota on one shot.

### 5. Assembly

- Generate narration from the approved script first. Listen for omissions, mispronunciations and clipping. Measure each approved segment and record its duration before editing.
- Order clips by script scene order and trim/stretch each clip to match its narration segment duration, so picture changes land on sentence boundaries.
- Use one consistent transition (for example a short crossfade) across the series.
- Background music stays barely-there: roughly 24 dB below the voice, ducked further under speech, with a short fade at the end. If viewers notice the music, it is too loud.
- First 2 seconds carry the title hook on screen; the final seconds carry the next-episode preview.

### 6. Narration

- Fix one voice and one speed for the series and record both in the series template. Never swap voices mid-series without telling the audience-facing owner first.
- Before committing to a voice, test-generate a short sample under the account's current plan. A saved favorite voice may belong to a premium tier whose entitlement has expired while the base membership still runs; the block only appears when generation is attempted.
- If the owner wants to audition voices personally, stop and wait for the choice. Do not pick a substitute and generate a full episode.
- After generating, transcribe the full narration and diff it against the script. Fix dropped or garbled segments only, then re-transcribe the whole track to confirm. No episode ships with an unchecked narration.

### 7. Subtitles

- Place subtitles in the lower-middle band of the frame, large enough to read on a phone without zooming; keep them clear of platform UI overlays at the very bottom.
- Align subtitle cues sentence by sentence to the actual narration timestamps, not to estimated timing.
- Bilingual subtitles are optional: primary language on top, secondary below, same cue timing. Decide per destination platform, not per episode.

### 8. Publishing

- Cover: character image plus the title hook in large type, readable at thumbnail size.
- Fill title, description, and topic tags from the series template; keep the title formula identical to step 1.
- Turn on the platform's AI-generated content declaration wherever one exists, and state AI generation in the description. This is part of the publishing checklist, not an afterthought.
- After publishing, open the public page and verify title, cover, subtitles, duration, and playability there. Backend status alone does not prove the episode is live or that the new cover took effect.
- Review data per episode: completion rate, follows/subscribes gained, comments. Feed the results back into topic and title choices.

### Cross-cutting rules

#### Copyright and likeness

- Stories come from public-domain sources or original writing. Music is royalty-free or self-made. Never use a real person's likeness, voice clone, or copyrighted character design without rights.
- Keep source notes per episode so any claim can be answered with where the material came from.

#### Platform rules differ

- Short-video platforms differ on pure-AI content, disclosure labels, and unattended/looped streams. Check each destination's current rules before adding it to the template, and record the differences in the template instead of assuming one rulebook.
- A version made once for another platform does not add that platform to later episodes. Only publish where the owner has approved for this series.

#### Cadence and stock

- Publish at a fixed time on a fixed cadence. Keep finished episodes in stock ahead of schedule so a generation outage or login expiry does not break the streak.
- Prepare scripts and covers in batches; generate audio/video in batches; publish one by one.

#### Comments as a topic source

- Pin one question per episode that invites a stance, not just praise. Reply to early comments while the episode is fresh.
- Mine comments for the next topics and for which hooks actually landed; log promising requests in the topic ledger.

#### Data thresholds and pivoting

- Define in advance what "working" means (for example a completion-rate floor and a follows-per-episode floor) and over how many episodes it is judged.
- If several consecutive episodes miss the threshold, change topic direction, title formula, or length tier — do not keep producing the same thing harder. Equally, do not kill a series over one weak episode.

#### Cover and title A/B

- Prepare two title/cover variants for important episodes. If early data is weak, swap the variant before concluding the topic failed; packaging and content are separate variables.

#### Archiving and naming

- One folder per episode, named with episode number and date. Inside, keep script, scene images, video clips, narration, subtitles, cover, and final render in separate subfolders or with clear prefixes.
- Version outputs instead of overwriting: a regenerated clip or re-cut final gets a new version suffix, so any published version can be traced back to its exact assets.
- Keep the topic ledger, series template, and per-episode source notes with the archive, not in chat history.

### Quality gate before publishing

An episode ships only when all of these are true:

1. Topic checked against the ledger; preview chain intact.
2. Every scene image checked for character and style consistency.
3. Every video clip checked for face/clothing drift; failures regenerated or replaced with stills.
4. Narration voice and speed match the template; full transcription diff is clean.
5. Subtitles aligned to real timestamps and readable on a phone.
6. Music sits under the voice; hook in the first 2 seconds; preview at the end.
7. AI declaration on; title, cover, tags from template.
8. Hand the approved package to the user. Verify the public page separately after the user publishes.

## Examples

- "Use the story short video pipeline to plan a daily vertical character-story channel; give me the plan first."
- "Produce the next episode in the preview chain: check the ledger, write the nine-part script, generate scene images and clips, narrate, subtitle, and publish with the AI declaration on."
- "This clip's face drifted — regenerate it within the retry budget, or fall back to the still image with a slow push-in."

## Limitations

- Image-to-video quality varies by provider; some scenes will fail consistency checks and need still-image fallback.
- Generation quotas and premium voice tiers can expire mid-series; preflight checks reduce but do not eliminate interruptions.
- Platform rules for AI content change frequently; destination rules must be re-checked before each new platform is added.
- The workflow guarantees process quality, not audience growth; topic and packaging still decide performance.

## Safety and side effects

- Prepares handoffs only for accounts and platforms the owner has approved for the series; AI-generated content declarations are turned on wherever the platform provides them.
- Stories come from public-domain or original material; music is royalty-free or self-made; no real person's likeness or voice clone is used.
- Generation steps consume quota/credits; retry budgets are set before production to bound spend.
- Login steps that need the owner (QR scan, SMS code) are batched into one request instead of interrupting per episode.

## Sources and related skills

- Related skill: serialized-episode-production (audio-first serialized episodes with the same ledger, voice, and verification discipline).
- Related skill: bilingual-picture-book-publishing (illustrated book production with the same character-consistency checks).
- Platform publishing is done through each destination's official creator tools (for example YouTube Studio, https://studio.youtube.com).
