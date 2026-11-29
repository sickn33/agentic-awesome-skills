---
name: image-ocr
description: "Read the text in images (screenshots, scans, document photos) with the AssetFeed OCR model. Use when given an image file or URL and asked for its text. Up to 8 images per request."
category: media
risk: safe
source: self
source_repo: assetfeed/claude-plugins
source_type: self
date_added: "2026-11-30"
author: AssetFeed
tags: [ocr, images, api]
tools: [claude, cursor, gemini, codex]
---

# Image OCR

## Overview

Sends images to the AssetFeed OCR model (`assetfeed/assetfeed-ocr-v1`) and returns the text it reads. Model page: https://assetfeed.com/models/ocr. API docs: https://assetfeed.com/models/ocr/api.

## When to Use

- The user gives a screenshot, scan or photo and asks for the text in it.
- The images are png, jpeg, webp or gif, at most 15 MB each, at most 8 per request.
- Use a local OCR tool instead when the image must not leave the machine.

## Prerequisites

- `ASSETFEED_API_KEY` in the environment. Keys: https://assetfeed.com/api-keys (sign-in required). Free accounts get 100 credits a month; pricing: https://assetfeed.com/pricing.
- `curl`, `jq` and `base64`.
- Network access to `https://api.assetfeed.com`. The images leave the machine. Tell the user before sending a local file. Images sent to OCR with free-plan credits may be stored for up to 24 months and used to train AssetFeed models ([inference data policy](https://assetfeed.com/inference-data-policy), section 3).

## How It Works

### 1. Establish the inputs

Collect the image URLs (http or https) or local file paths. Check the count and size limits. Never print the API key.

### 2. Perform the OCR

For an image URL:

```bash
jq -n --arg url "$IMAGE_URL" '{
  model: "assetfeed/assetfeed-ocr-v1",
  messages: [{role: "user", content: [{type: "image_url", image_url: {url: $url}}]}]
}' | curl -sS -X POST https://api.assetfeed.com/api/v1/models/chat/completions \
  -H "Authorization: Bearer $ASSETFEED_API_KEY" \
  -H "Content-Type: application/json" \
  -d @-
```

For a local file, build a base64 data URL first (`MIME` is `image/png`, `image/jpeg`, `image/webp` or `image/gif`) and pass it with `--rawfile`:

```bash
{ printf 'data:%s;base64,' "$MIME"; base64 < "$IMAGE_FILE" | tr -d '\n'; } > "$TMPDIR/ocr-image.txt"
jq -n --rawfile url "$TMPDIR/ocr-image.txt" '{
  model: "assetfeed/assetfeed-ocr-v1",
  messages: [{role: "user", content: [{type: "image_url", image_url: {url: $url}}]}]
}' | curl -sS -X POST https://api.assetfeed.com/api/v1/models/chat/completions \
  -H "Authorization: Bearer $ASSETFEED_API_KEY" \
  -H "Content-Type: application/json" \
  -d @-
rm "$TMPDIR/ocr-image.txt"
```

For several images, add one `image_url` part per image to `content`. The request is not streamed.

### 3. Verify and report

The text is in `choices[0].message.content`. Return it as read and do not rewrite it. HTTP errors: 401 the key was rejected, 402 not enough credits, 429 rate limit exceeded.

## Examples

```text
User request: Get the text from receipt.png.
Inputs: receipt.png (png, under 15 MB), ASSETFEED_API_KEY set.
Expected result: the text in the image, returned as read.
```

## Limitations

- At most 8 images per request, 15 MB each. Formats: png, jpeg, webp, gif.
- Not tested against the live API in this submission: no key was used. Request and response fields follow AssetFeed's reference client code.
- OCR can misread low-quality images. Do not treat the output as verified.

## Safety and side effects

Read-only for the local machine apart from one temporary file for the base64 data URL, which the steps remove. The images are sent to `api.assetfeed.com` over HTTPS. The API call uses credits from the account that owns the key.
