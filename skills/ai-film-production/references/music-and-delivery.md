# Music and delivery (Stages 4, 10 and 12)

How to make the one music cue, cut picture to it, and get a finished file onto a platform correctly labelled, captioned and loud enough. Music theory and the "music used once" rule are in `editing-sound-music.md` (A4, B2, B5, B7, B8).

## 1. ACE-Step: the score

- **What:** an open music-generation model. Current repo: [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) (code MIT; model card [ACE-Step/Ace-Step1.5](https://huggingface.co/ACE-Step/Ace-Step1.5) says the generated music may be used commercially). The older v1 ([ACE-Step v1 3.5B](https://huggingface.co/ACE-Step/ACE-Step-v1-3.5B)) is Apache-2.0 and asks users to verify originality and disclose AI involvement. Check the current card before a commercial release.
- **Run:** clone the repo, `uv sync`, then `uv run acestep` (Gradio UI on port 7860); on a Mac, `./start_gradio_ui_macos.sh` uses MLX. A Python API exists (`acestep.inference`: `GenerationParams(caption=..., lyrics=..., duration=...)`, `generate_music(...)`); see the repo's `docs/en/INFERENCE.md` for the exact signature. GPU-heavy: run it when Kontext and LTX are idle.
- **Prompting:**
  - `caption` = genre and style tags, comma-separated: instrumentation, mood, tempo, arrangement shape. Example for a mock-epic swell: `cinematic, wordless male choir, low strings, slow build, 120 bpm, crescendo, no drums`.
  - `lyrics` = `[Instrumental]` for score (sung lyrics fight dialogue and cannot be lip-synced reliably).
  - `duration` = the span you need plus at least 4 s (10–600 s accepted). `cut.py` refuses a cue shorter than the music span plus 1 s.
  - Describe the music, never an artist or a copyrighted song.
  - Generate 4–8 variants with different seeds and pick by ear against the picture.
- **Generate before the picture cut** (Machliss, Nolan's composers: `editing-sound-music.md` B5, B8): the cue fixes the shot lengths in its span, not the other way round.

## 2. Measuring bars and cutting to them

1. Measure the tempo; do not trust the caption's bpm tag:
   ```sh
   uv run --with librosa python -c "import librosa;y,sr=librosa.load('score.wav');t,_=librosa.beat.beat_track(y=y,sr=sr);print(float(t))"
   ```
2. A 4/4 bar lasts `240 / bpm` seconds. LTX clips are `8k+1` frames at 24 fps, so some tempos fit bars exactly: **120 bpm** → bar 2.0 s = 48 frames (render 49); **90 bpm** → bar 2.667 s = 64 frames (render 65). Prefer these tempos when the cut must sit on bars.
3. Set the `use` of each shot inside the music span to whole or half bars (after any `speed` retime: screen time = `use`). Never `atempo` the music to fit picture.
4. Mark the entry shot `"music": "in"` and the hard-out shot `"music": "cut"`; `cut.py` finds the window of the cue with the biggest loudness rise of that length and places it, with a 0.25 s fade-in and a 10 ms hard-out onto room tone.
5. Listen for the out: the bed must be audible under the cut, never digital silence (`editing-sound-music.md` A4).

## 3. Cover and thumbnail from the hook frame

- The cover is the frame that poses the dramatic question, usually inside the first 3 s, never the title card and never a lens-stare.
- `ffmpeg -ss 1.2 -i out/episode.mp4 -frames:v 1 -q:v 2 out/cover.jpg` (step through to find the frame).
- Keep faces and any cover text inside the safe zones (`formats.md` §3); profile grids crop the cover, so check the crop in the app before posting.
- Optional title on the cover: 2–4 words, large, high contrast, centre band. No clickbait the film does not pay off.

## 4. Platform checklist (caption, hashtags, AI label)

| | Instagram Reels | TikTok | YouTube Shorts |
|---|---|---|---|
| **AI label** | Meta's "AI info" label covers content "created with AI, including photorealistic images and videos" ([Meta newsroom](https://about.fb.com/news/2024/04/metas-approach-to-labeling-ai-generated-content-and-manipulated-media/)). Since Dec 2026, unlabelled realistic AI content can be made ineligible for recommendations; fix by self-disclosing (update on the same Meta page; [TechCrunch](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/)). The toggle sits in the final sharing screen's advanced settings ("AI label"); its exact wording was not verifiable from the help page, so check the app | Required for realistic AI-generated images, audio and video; turn on **More options → AI-generated content** before posting ([TikTok support](https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content); the page was unreachable when checked, so confirm in the app). TikTok may also auto-label | Required for realistic altered or synthetic content, including "a realistic scene that didn't happen": in YouTube Studio, **Attributes → AI use (altered or synthetic content) → Yes** ([YouTube Help](https://support.google.com/youtube/answer/14328491)) |
| **Captions file** | Burned-in subtitles; turn the app's auto-captions off if they would double up | Burned-in; same | Upload `out/episode.srt` as a subtitle track as well as the burned-in text |
| **Post caption** | The hook in one plain line or the premise; no spoilers of the turn | Same | Title = the hook; description may add credits and tools |
| **Hashtags** | 2–4 specific ones (format, genre, AI film) | 2–4 | 1–3 (#Shorts not required) |
| **Credits** | Tools and model credits in the caption or a comment if a licence asks for it | Same | Description |

Rule for every platform: **label every photoreal AI film**, even where the rule is ambiguous; labelled posts keep their reach and the label costs nothing.

## 5. Final QC (before the user posts)

1. **Loudness:** `ffmpeg -i out/episode.mp4 -af ebur128 -f null - 2>&1 | tail -12` → integrated −14 ±1 LUFS, true peak ≤ −1 dBTP; dialogue at least 7 dB above the bed and music during lines (`editing-sound-music.md` Part C).
2. **File:** H.264 yuv420p, AAC 48 kHz, `+faststart`; runtime inside `bible.runtime`; `out/episode.srt` present and in sync (open it in a player that loads sidecar subtitles).
3. **Frames:** first frame is in tension (it is also the auto-thumbnail); last frame is the ending image, not black; no lens-stares, extra people, morphs or subtitle overlaps when stepping the cuts.
4. **Two phones:** watch on two different phones, once with sound and once muted, at normal brightness. Look for banding in dark or rain gradients (Weiland, `cinematography.md` Part C) and text under the platform UI.
5. **Private upload:** upload as private/draft (or "only me"), download the platform's version, and re-run `ebur128` on it; check the platform did not crop the subtitles or re-normalise the mix badly.
6. **Label and caption** per §4. Then show the user the cut, the screening scores and this QC list.
