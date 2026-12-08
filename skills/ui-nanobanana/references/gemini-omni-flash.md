# Gemini Omni Flash

Google's GA multimodal video generation and conversational editing model (`gemini-omni-1.2-flash`, upgrading `gemini-omni-1.1-flash`). Generates `3s`–`15s` clips (`10s` default) at 24 FPS with synchronized audio across `360p`, `720p` (default), `1080p`, and `4k`, and supports first-frame-to-video (`3s`–`15s`), first-and-last-frame keyframe interpolation (`3s`–`10s`), reference-to-video (up to 6 reference images or up to 3 reference videos), scene extension (`3s`–`10s` per turn, up to `30s` cumulative length), and multi-turn conversational video editing.

| Field | Value |
|---|---|
| Model ID | `gemini-omni-1.2-flash` |
| Provider | Gemini API (Google AI Studio key) |
| API | Interactions API — `client.interactions.create` |
| Method | Sync for standard clips (inline base64); large outputs (>4MB / >720p) use `delivery: "uri"` via the Files API |
| Type | Video |
| API key | `GEMINI_API_KEY` env var |
| Docs | https://ai.google.dev/gemini-api/docs/omni |
| Cost | ~$0.10 / second at 720p ($17.50 / 1M video output tokens at ~5,792 tokens/s; $1.50 / 1M input tokens; $9.00 / 1M text output tokens) — quote current pricing from https://ai.google.dev/gemini-api/docs/pricing and get approval before running (see SKILL.md, Rules) |

`gemini-omni-1.1-flash` is superseded by `gemini-omni-1.2-flash` (`gemini-omni-flash-preview` and the Gemini API `veo-3.1-*-preview` endpoints were shut down on 2026-10-22; `veo-3.0-*` shut down 2026-06-30).

## Request (Python, `google-genai >= 3.2.0` SDK)

### Text-to-video (3s–15s, with bounded request timeout & atomic write)
```python
import base64
import os
import uuid
from pathlib import Path
from google import genai
from google.genai import types

client = genai.Client(http_options=types.HttpOptions(timeout=300_000))  # 5-minute HTTP bound in ms
try:
    interaction = client.interactions.create(
        model="gemini-omni-1.2-flash",
        input=prompt,
        response_format={
            "type": "video",
            "aspect_ratio": "16:9",  # "16:9" (default) | "9:16"
            "resolution": "720p",    # "360p" | "720p" (default) | "1080p" | "4k"
            "duration": "10s",       # "3s" to "15s" ("10s" default)
        },
    )
finally:
    if hasattr(client, "close"):
        client.close()

out_path = Path(output_path)
if out_path.is_symlink() or out_path.exists():
    raise RuntimeError(f"Refusing symlink or existing destination: {out_path}")
raw_video = base64.b64decode(interaction.output_video.data)
tmp_path = out_path.parent / f".{out_path.name}.{uuid.uuid4().hex}.part"
try:
    tmp_path.write_bytes(raw_video)
    os.replace(tmp_path, out_path)
finally:
    if tmp_path.exists():
        tmp_path.unlink(missing_ok=True)
```

### First-frame-to-video (`3s`–`15s`) & first/last frame interpolation (`3s`–`10s`)
Gemini Omni 1.2 Flash binds uploaded images and videos to their roles using **natural language** based on their order in `input` (do **not** use deprecated `<FIRST_FRAME>`, `<LAST_FRAME>`, or `<IMAGE_REF_N>` tags):
```python
import base64
import mimetypes
import os
import uuid
from pathlib import Path
from google import genai
from google.genai import types

frame_bytes = Path(image_path).read_bytes()
if frame_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
    mime_type = "image/png"
elif frame_bytes.startswith(b"\xff\xd8\xff"):
    mime_type = "image/jpeg"
elif frame_bytes[:4] == b"RIFF" and frame_bytes[8:12] == b"WEBP":
    mime_type = "image/webp"
else:
    mime_type, _ = mimetypes.guess_type(str(image_path))
if mime_type not in {"image/png", "image/jpeg", "image/webp"}:
    raise ValueError(f"Unsupported starting-frame MIME {mime_type} for {image_path}")

client = genai.Client(http_options=types.HttpOptions(timeout=300_000))
try:
    interaction = client.interactions.create(
        model="gemini-omni-1.2-flash",
        input=[
            {"type": "image", "data": base64.b64encode(frame_bytes).decode("utf-8"), "mime_type": mime_type},
            {"type": "text", "text": f"Use this image as the starting frame. {prompt}"},
        ],
        response_format={"type": "video", "aspect_ratio": "16:9", "resolution": "720p", "duration": "5s"},
    )
finally:
    if hasattr(client, "close"):
        client.close()

out_path = Path(output_path)
if out_path.is_symlink() or out_path.exists():
    raise RuntimeError(f"Refusing symlink or existing destination: {out_path}")
tmp_path = out_path.parent / f".{out_path.name}.{uuid.uuid4().hex}.part"
try:
    tmp_path.write_bytes(base64.b64decode(interaction.output_video.data))
    os.replace(tmp_path, out_path)
finally:
    if tmp_path.exists():
        tmp_path.unlink(missing_ok=True)
```
For a seamless looping UI background video (`3s`–`10s`), pass the same image twice and prompt: `"Use the first image as the starting frame and the second image as the final frame."`

### Stateful editing & multi-turn video extension (`3s`–`10s` per turn, up to `30s` total)
Chain an edit or a continuation onto a prior generation without re-uploading the video (and optionally include up to 6 reference images):
```python
client = genai.Client(http_options=types.HttpOptions(timeout=300_000))
try:
    edited = client.interactions.create(
        model="gemini-omni-1.2-flash",
        previous_interaction_id=interaction.id,
        input="Make the violin invisible. Keep everything else the same.",  # or "Extend this video: the camera pans across the mountains."
    )
finally:
    if hasattr(client, "close"):
        client.close()
```

### Extending an uploaded video (bounded upload -> ACTIVE poll -> generation)
Uploaded source videos enter `PROCESSING` on the Files API; share one `deadline` across upload, `ACTIVE` polling, and `interactions.create`:
```python
deadline = time.monotonic() + 600.0
video_file = call_bounded(lambda c: c.files.upload(file="my_video.mp4"), deadline)  # source up to 15s
while getattr(video_file.state, "name", video_file.state) != "ACTIVE":
    if getattr(video_file.state, "name", video_file.state) == "FAILED":
        raise RuntimeError(f"Uploaded video processing failed: {video_file.name}")
    rem_s = deadline - time.monotonic()
    if rem_s <= 0:
        raise TimeoutError(f"Timed out waiting for uploaded video {video_file.name}")
    time.sleep(min(3.0, rem_s))
    video_file = call_bounded(lambda c: c.files.get(name=video_file.name), deadline)

extended = call_bounded(
    lambda c: c.interactions.create(
        model="gemini-omni-1.2-flash",
        input=[
            {"type": "video", "uri": video_file.uri, "mime_type": "video/mp4"},
            {"type": "text", "text": "Extend this video: the scene continues as dusk falls."},
        ],
        response_format={"type": "video", "duration": "10s"},
    ),
    deadline,
)
```

### Large outputs (>4MB / 1080p / 4K) — end-to-end deadline across create, poll, download, and atomic write
Every SDK call (`interactions.create`, each `files.get` poll, and the final `files.download`) plus inter-poll sleeps and atomic staging commit must share **one monotonic `deadline`**, shrinking `types.HttpOptions(timeout=timeout_ms)` to the remaining budget on every call and cleaning up `.part` staging files on timeout or error:
```python
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
import os
import re
import time
import uuid
from pathlib import Path
from urllib.parse import urlparse
from google import genai
from google.genai import types

def call_bounded(fn, deadline: float):
    remaining_s = deadline - time.monotonic()
    if remaining_s <= 0:
        raise TimeoutError("End-to-end deadline exceeded before SDK call.")
    timeout_ms = max(1, int(remaining_s * 1000))
    scoped = genai.Client(http_options=types.HttpOptions(timeout=timeout_ms))
    close_fn = getattr(scoped, "close", None)
    pool = ThreadPoolExecutor(max_workers=1)
    fut = pool.submit(fn, scoped)
    try:
        res = fut.result(timeout=remaining_s)
    except FuturesTimeoutError as exc:
        fut.cancel()
        raise TimeoutError(f"SDK call exceeded remaining {remaining_s:.2f}s deadline.") from exc
    finally:
        if callable(close_fn):
            try:
                close_fn()
            except Exception:
                pass
        pool.shutdown(wait=False, cancel_futures=True)
    if time.monotonic() > deadline:
        raise TimeoutError("SDK call finished after end-to-end deadline expired.")
    return res

total_budget_s = 600.0  # 10-minute end-to-end budget (use 900.0 for 15s 4K clips)
poll_interval_s = 5.0
deadline = time.monotonic() + total_budget_s

out_path = Path(output_path)
if out_path.is_symlink() or out_path.exists():
    raise RuntimeError(f"Refusing symlink or existing destination: {out_path}")

interaction = call_bounded(
    lambda c: c.interactions.create(
        model="gemini-omni-1.2-flash",
        input=prompt,
        response_format={"type": "video", "resolution": "1080p", "duration": "10s", "delivery": "uri"},
    ),
    deadline,
)

video_output = interaction.output_video
parsed = urlparse((video_output.uri if video_output else "") or "")
match = re.fullmatch(r"/(?:v1(?:beta)?/)?(files/[a-z0-9-]+)", parsed.path)
if parsed.scheme != "https" or parsed.hostname != "generativelanguage.googleapis.com" or parsed.query or parsed.fragment or not match:
    raise RuntimeError(f"Untrusted or malformed video output URI: {getattr(video_output, 'uri', None)}")
resource_name = match.group(1)

while True:
    f_info = call_bounded(lambda c: c.files.get(name=resource_name), deadline)
    state = getattr(f_info.state, "name", f_info.state)
    if state == "ACTIVE":
        break
    if state == "FAILED":
        raise RuntimeError(f"Video generation failed on Files API ({resource_name}, interaction={interaction.id}).")
    remaining_s = deadline - time.monotonic()
    if remaining_s <= 0:
        raise TimeoutError(f"Timed out polling {resource_name} (interaction={interaction.id}); check remote status before rerunning.")
    time.sleep(min(poll_interval_s, remaining_s))

# Final download is bounded by the SAME remaining deadline budget
video_bytes = call_bounded(lambda c: c.files.download(file=resource_name), deadline)
if not video_bytes:
    raise RuntimeError(f"Downloaded empty video payload for {resource_name}")

out_path.parent.mkdir(parents=True, exist_ok=True)
tmp_path = out_path.parent / f".{out_path.name}.{uuid.uuid4().hex}.part"
committed = False
try:
    tmp_path.write_bytes(video_bytes)
    if time.monotonic() > deadline:
        raise TimeoutError(f"Deadline expired before committing {out_path} (interaction={interaction.id}).")
    os.replace(tmp_path, out_path)
    committed = True
finally:
    if not committed and tmp_path.exists():
        tmp_path.unlink(missing_ok=True)
```

## Response handling

The inline path returns `output_video.data` as base64 — decode with `base64.b64decode` before writing; don't treat it as raw bytes. For videos larger than 4MB (such as `1080p` or `4k` outputs), use `delivery: "uri"`, poll `client.files.get` until `ACTIVE` (checking `FAILED` too), and download immediately — note that `output_video.uri` is only returned on the initial creation response, whereas a later `GET /v1/interactions/{id}` returns inline base64. Always verify the `.mp4` landed on disk and is non-empty before writing the sidecar, and log `interaction.id` in `response_id`.

## Notes

- **Reference media rules in 1.2:** Up to **6 reference images** work across new video generation (R2V), video editing, and prompt-based video extension (including `15s` clips). Reference videos are supported for new video generation only (up to 3 reference videos on `3s`–`10s` clips; max 1 reference video on `11s`–`15s` clips).
- **Natural-language media binding:** Do not use deprecated `<FIRST_FRAME>`, `<LAST_FRAME>`, `<IMAGE_REF_*>`, or `<VIDEO_REF_*>` tags. Refer to uploaded images/videos in plain natural language (`"Use this image as the starting frame..."`).
- **Explicit `task` hint (fallback only):** Leave `generation_config.video_config.task` unset by default (especially when extending a video with reference images, as `task="extend"` blocks reference images). Use `task` only if natural-language prompting is ambiguous.
- **Single-shot vs multi-shot default:** By default, Omni Flash crafts a multi-shot narrative. If the user wants one continuous shot, include `"In a single unbroken scene, no scene cuts"` in the prompt.
- **Cost & approval gate:** Billed per output token (~$0.10/sec at 720p; ~`$1.01` for a 10-second clip) with no free tier. Quote expected duration, resolution, and cost and wait for explicit approval before every call.
