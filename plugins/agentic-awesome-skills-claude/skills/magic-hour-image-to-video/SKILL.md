---
name: magic-hour-image-to-video
description: "Animate a still frame into video with Magic Hour MCP or API: inspect the start frame first, direct subject and camera motion, and verify the rendered clip."
category: media
risk: critical
source: https://github.com/magichourhq/skills/tree/bc51d5b07d96e53dc67d1d9a0c11d8836bbaad8f/skills/magic-hour-image-to-video
source_repo: magichourhq/skills
source_type: official
license: MIT
license_source: https://github.com/magichourhq/skills/blob/bc51d5b07d96e53dc67d1d9a0c11d8836bbaad8f/skills/magic-hour-image-to-video/LICENSE.txt
date_added: "2026-12-16"
author: magichourhq
tags: [magic-hour, image-to-video, video-generation, ai-video, media-api]
---

# Magic Hour Image to Video

Adapted from the official [Magic Hour Skills](https://github.com/magichourhq/skills/tree/bc51d5b07d96e53dc67d1d9a0c11d8836bbaad8f/skills/magic-hour-image-to-video) bundle under the [MIT License](LICENSE). Produce a usable short video by validating the appearance of the start frame first, then directing motion and verifying the finished clip.

## When to Use

- Use when the user asks to animate a portrait, character, product photo, artwork, or scene into a short video with Magic Hour.
- Use when an image-to-video request needs a curated or edited start frame before motion generation, or a multi-beat sequence derived from a consistent visual anchor.
- Do not use for plain text-only scripts, local-only video editing without Magic Hour, or non-Magic Hour media providers (see `atlas-cloud-media` or `ad-creative-video` for other workflows).

## Prerequisites

- An authorized Magic Hour account and either the Magic Hour creation MCP (`https://mcp.magichour.ai/`) or direct HTTPS API access using an externally stored `MAGIC_HOUR_API_KEY` (never hardcoded in source files or transcripts).
- For first-time access, use the [provider sign-in page](https://magichour.ai/mcp). Keep credentials out of chat.
- Note that `https://docs.magichour.ai/mcp` searches documentation only and cannot generate media.
- Live image and video creation requests send prompts and uploaded reference assets to Magic Hour servers, spend Magic Hour credits, and return downloadable media files. Confirm user budget and scope before submitting billable jobs.
- Before selecting a model, resolution, or duration, inspect the live tool schema or the [current Magic Hour OpenAPI spec](https://docs.magichour.ai/api-reference/openapi.json).
- **Confirm the live tool names and schema before spending:** MCP tool names can vary by client or change over time. The names used below match the pinned upstream guide, but treat them as illustrative until you inspect the connected server's actual tool list and schema. Use the server's real tool names and arguments; if a tool is missing, use the matching REST route or ask the user before spending credits.

## Workflow

### 1. Define the shot and constraints

Extract or infer from the user brief:

- Delivery aspect ratio, resolution, and duration.
- Subject, product, character, setting, and fixed details (identity, geometry, packaging, logo, text, colors, wardrobe, background).
- One primary subject action and one clear camera move (or an explicit locked camera).
- Failure conditions to reject (warped face, altered label, unreadable text, unwanted cut, or final-frame collapse).

Keep each short clip to one coherent beat. For multi-shot stories, derive each shot's start frame from the same approved identity reference rather than chaining unreviewed edits.

### 2. Build and inspect the start frame first

- If the user references a saved character or asset, look it up via `list_saved_items` (or `GET /v1/saved-items`) and use its durable `IMAGE` `file_path` directly without re-uploading.
- If a source image exists and needs composition, wardrobe, background, lighting, or cleanup edits, call `edit_image` stating both the desired change and everything that must remain unchanged.
- If no source image exists, generate one at the target video aspect ratio with `generate_image`.
- If the supplied image already satisfies the shot, animate it directly.

Wait for completion with `wait_for_image_project` and inspect the still before animating. Do not rely on image-to-video to repair a flawed start frame; fix appearance issues with the smallest targeted edit within the user's authorized budget.

### 3. Upload local inputs safely (API route)

If animating a local file outside a hosted `file_path`:

1. Request a presigned upload URL with `get_upload_urls` for the real file type and extension.
2. Upload raw bytes to `upload_url` via HTTPS `PUT` without attaching the Magic Hour bearer token to the storage request.
3. Pass the returned `file_path` to the video creation call.

### 4. Animate the approved frame

Call `create_video_from_image` (or `POST /v1/image-to-video`) with the approved `file_path` and a motion prompt written around change over time:

- Subject motion with explicit speed and direction.
- Camera motion, or an explicit locked camera.
- Subtle environmental motion (light, fabric, hair, steam, particles).
- Elements that must stay fixed, plus desired timing and held final frame.

Avoid redescribing the entire still in fresh visual language, which encourages the model to redesign the subject. Use an end frame only when the live schema confirms support for the chosen model, resolution, and duration. Submit once, record the project ID, and poll via `wait_for_video_project` (or matching project `GET` route). Never automatically retry an ambiguous creation `POST`; check the recorded project ID first.

### 5. Verify and deliver

After the job reports `complete`, inspect the downloaded clip's dimensions, duration, audio presence, first frame, midpoint, last frame, and any transition for flicker, warping, label drift, or unexpected fades. If a criterion fails, adjust only the smallest relevant input within the authorized budget. Return the saved clip or download link, image and video project IDs, and any observed limitations.

For a requested trim, reframe or title, keep the master. If the connected server exposes `trim_video`, `reframe_video` or `add_text_to_video`, confirm the specific edit, data transfer and credit cost first. Reuse the completed project ID, then poll the new project ID with `wait_for_video_project`. If unavailable, use an authorized local editor. Do not regenerate the clip for a deterministic edit.

## Examples

Illustrative offline workflow preview (no live API call or credits spent):

```text
User request: Animate an approved 9:16 portrait still of a studio speaker into a 5-second intro clip with a slow push-in and no camera cuts.
Inputs: Approved start-frame file_path from Magic Hour storage, target duration 5s, locked wardrobe and background constraints.
Motion prompt: "The speaker smiles subtly and nods once toward the lens while ambient studio rim light shifts softly across the background. Slow, steady camera push-in. Preserve face identity, clothing, framing, and background. No cuts; hold the final frame."
Expected result (illustrative): One video project ID returned by create_video_from_image, polled to complete via wait_for_video_project, then verified at first frame, midpoint, and final frame for identity stability and absence of flicker before delivery.
```

## Limitations

- Requires an existing Magic Hour account, active credits, and authorized MCP or API credentials; cannot run offline or without network access.
- A queued job or project ID alone is not a finished deliverable; output quality cannot be guaranteed without inspecting the rendered frames.
- Checking only three still frames cannot prove the absence of mid-clip flicker; full playback review is needed when available.
- End-frame conditioning, maximum duration, and resolution options vary by live model schema and must be checked against current schemas before submission.
- Does not bundle executable scripts or SDK packages; extended multi-shot and setup guides live in the pinned upstream repository.

## Safety and Side Effects

- **External data transfer:** Prompts, text instructions, and uploaded or referenced image assets are transmitted to Magic Hour (`mcp.magichour.ai` / `api.magichour.ai`). Do not upload confidential, unredacted, or unauthorized media.
- **State changes and cost:** Creation calls consume Magic Hour credits and create remote image/video projects; downloads write local media files. Always confirm budget and output path before billable runs and never auto-retry ambiguous `POST` requests.
- **Credentials:** Keep `MAGIC_HOUR_API_KEY` in an approved secret store or environment variable; never place tokens in prompts, source files, logs, or presigned storage `PUT` requests.

## Sources and Related Skills

- Official upstream skill (pinned commit): [magichourhq/skills — magic-hour-image-to-video](https://github.com/magichourhq/skills/tree/bc51d5b07d96e53dc67d1d9a0c11d8836bbaad8f/skills/magic-hour-image-to-video)
- Retained upstream license: [MIT License](LICENSE)
- Product documentation: [Magic Hour Image to Video](https://magichour.ai/products/image-to-video)
- API schema reference: [Magic Hour OpenAPI Specification](https://docs.magichour.ai/api-reference/openapi.json)
- MCP authentication guide: [magichourhq/magic-hour-mcp user guide](https://github.com/magichourhq/magic-hour-mcp/blob/main/user.md)
- Related catalog skills: `atlas-cloud-media`, `ad-creative-video`
