# Formats, captions and exports

## Sizes

| Use | Size | Notes |
|---|---|---|
| YouTube, sites, talks | 1920x1080 | `--format wide` |
| Shorts, Reels, TikTok, Stories | 1080x1920 | `--format vertical` |
| Feeds | 1080x1080 | `--format square` |

30 fps suits graphic work. Use 60 only for fast interface scrolling, and 24 for a film feel with footage.

## Vertical is a new design

Do not crop the wide film. Lay it out again: stack things that were side by side, use one idea for each screen, and set type about 1.35 times larger.

- App buttons cover the edges. Keep words between y 288 and 1248, and x 120 and 888. These are cautious values used in practice, since platforms change their layouts and publish few numbers. The checker uses wider limits, so a pass there is the minimum.
- The first frame must work as a still, with its words already readable.
- Many people watch without sound, so the words on screen must carry the story. Add captions if there is a voice.
- Something changes about every 2 seconds. 15 to 30 seconds is plenty.

## Captions

`v.captions(VOICE, { max: 5 })` shows short groups and colours each word as it is spoken. Leave out lines that are on screen already with `VOICE.filter(...)`.

- Wide: two lines at most, about 42 characters a line. Vertical: 2 to 5 words at 60 to 80 px, near the lower middle.
- Captions never cover the subject. Move them for that scene, or move the subject.
- Do not caption words that are already on screen in large type.
- For a separate file, write SRT from `build/voice.json`. For an approved speech edit, check the upstream export `build/talk.srt` against the final cut.

## Exports

```bash
# Small looping preview for a README (GitHub shows WebP and GIF in the page, but not a committed MP4)
uv run "$SKILL"/scripts/preview.py DIR/build/video.mp4 preview.webp --from 2 --dur 8 --width 800
# Smaller MP4 for the web
ffmpeg -i build/video.mp4 -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart small.mp4
# A cover image
node "$SKILL"/scripts/render.mjs DIR --still 1.5
```

Choose the cover yourself: the frame with the strongest shape and at most five words.
