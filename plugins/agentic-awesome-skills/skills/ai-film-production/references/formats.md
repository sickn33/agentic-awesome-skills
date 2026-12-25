# Formats: beyond the 45-s dialogue sitcom

The stages and gates in SKILL.md hold for every format. What changes is the beat template, the sound path, the frame and the budgets. Set them in Stage 1 and record them in `bible.json`.

## 1. Beat templates (time-coded for 30–60 s)

Every template keeps the constants: frame 1 already in tension, an open question by 3 s, one value turn, an ending on an image or a silent reaction (`screenwriting-comedy.md` §1).

| Format | Beats (for 45 s; scale linearly) | Word budget | Notes |
|---|---|---|---|
| **Comedy / sitcom** | Rule or game stated in tension (0–4 s) → two heightens (4–25) → false win (25–32) → disproof/turn on a reaction (32–40) → button or "Rule N+1" tag (40–45) | ≤60 | `screenwriting-comedy.md`; the example in `examples/flat4b/` |
| **Drama** | Want visible in frame 1 (0–3) → obstacle (3–12) → attempt fails, stakes rise (12–25) → choice under pressure (25–35) → consequence held on a face (35–45) | ≤40 | One silence of ≥2 s is worth more than a line; music optional, once |
| **Horror / thriller** | Normality with one wrong detail (0–5) → the detail is noticed (5–15) → investigation, sound before image (15–30) → reveal withheld, then partial (30–40) → final image that re-reads the first (40–45) | ≤20 | Sound-first (§2); keep the threat off-screen or out of focus (AI monsters read as AI); dark frames hide artefacts but crush faces, so keep eyes lit |
| **Ad / brand** | Problem the viewer recognises (0–3) → product/agent enters as a cause, not a logo (3–10) → transformation shown, not told (10–25) → payoff image with the brand (25–30) | ≤30 for 30 s | One message ("stay on message", NFTS commercials brief); claims need substantiation; logos and real people need rights |
| **Wordless / ambient** | Establish the world and one figure (0–5) → a small want or disturbance (5–15) → the figure listens/looks; cut motivated by sound (15–25) → turn as a literalised idea or a point-of-view flip (25–30) | 0 | §2 sound-first path; `screenwriting-comedy.md` "Extra checks for a wordless micro-film" |
| **Music-led reel** | Cut to bars (§2 of `music-and-delivery.md`); one visual idea per 4 or 8 bars; the drop or downbeat lands on the turn | 0 | No lip-sync to sung lyrics (unreliable with one-speaker LTX); performances read as behaviour |

## 2. Wordless and ambient films: the sound-first path

Skip `lines.json` and `voices.py` entirely. Shots have `dur` instead of `voice`.

1. Write the "fable" (3 plotless sentences) and the beat list with a stopwatch: act each beat out; any beat over 5 s is two beats (`screenwriting-comedy.md` 2.9).
2. **Build the soundtrack first** (NFTS animation workshop: sound designers build the track, then the picture is made to it): the bed (`location.bed`: `room`, `rain`, or `none` and your own ambience), 3–5 key sounds, one music cue if any (`music-and-delivery.md`).
3. Set every shot's `dur`/`use` to the sound's timing, then render. LTX's own audio becomes foley on silent shots (`cut.py` uses it when the shot has no voice and no retime).
4. Mute test with no captions: the story must survive. Then the sound-on pass: one sound must do narrative work (C10).

## 3. Aspect ratios, sizes, safe zones, close-up budgets

Set `"aspect"` in `bible.json`; every script follows. Sizes are multiples of 32 for LTX.

| Aspect | Size (W×H) | Where | Safe zone guidance | Subtitle position (`subs`) | Tight CU budget per 45 s (house rule, scaled from van Hoytema's inflation point) |
|---|---|---|---|---|---|
| 9:16 | 704×1280 | Reels, TikTok, Shorts | Meta's Reels **ads** guide: keep key elements out of the top 14%, bottom 35% and 6% each side ([Meta](https://www.facebook.com/business/ads-guide/update/video/instagram-reels)). TikTok publishes downloadable templates rather than numbers ([TikTok ads specs](https://ads.tiktok.com/help/article/video-ads-specifications?lang=en)); YouTube publishes none for Shorts. Treat the Meta numbers as the conservative default for all three | `{"x": 0.455, "bottom": 0.625}` (centre left of the right-hand buttons, above the bottom UI) | 2 tight + 1 ECU: a 9:16 mid already reads big, so inflation sets in fast |
| 4:5 | 896×1120 | Instagram feed | Feed crops to 4:5; less UI over the picture | `{"x": 0.5, "bottom": 0.85}` | 3 tight + 1 ECU |
| 1:1 | 1024×1024 | Feed, carousels | Little UI | `{"x": 0.5, "bottom": 0.88}` | 3 tight + 1 ECU |
| 16:9 | 1280×704 | YouTube, festival, desktop | Keep titles inside the central ~90% (broadcast title-safe convention; no platform number) | `{"x": 0.5, "bottom": 0.9}` | 4 tight + 1 ECU: wides and two-shots side by side work again |

Composition changes with the frame: 9:16 stacks characters in depth and puts an OTS shoulder in the bottom quarter (`cinematography.md` Part C); 16:9 restores side-by-side two-shots and lateral blocking. Upload at the platform's maximum (1080×1920 is the usual 9:16 upload; upscale the final with LTX's upscaler or a video upscaler, or upload 704×1280 as is). Shorts are limited to 1080p and up to 3 minutes ([YouTube Help](https://support.google.com/youtube/answer/10059070)).

## 4. Stylised and animated looks

- **Why:** audiences are least comfortable with synthetic performers replacing actors and most accepting of AI animation and effects (Luminate, `ai-film-case-studies.md` §4); Critterz and Coca-Cola's 2025 ad moved to stylised animals to avoid the uncanny face. Meta exempts clearly stylised work from its photoreal AI label rule, but disclose anyway where unsure.
- **How:** put the style in the bible's `tone` and in the generation prompt of **every sheet and plate** (style comes from the sheets, because every keyframe is an edit of them). Drop the photoreal clause from the compiled prompt: edit the fixed sentence in `bible.prompt()` ("Photorealistic cinematic frame, natural skin texture…") to the style's own vocabulary ("flat cel-shaded animation, clean line art, limited palette").
- **Identity gate:** ArcFace works on semi-realistic styles but is unreliable on cartoons; for strongly stylised faces, replace the score with a side-by-side eye check against the sheet and log it.
- **Motion:** stylised looks tolerate held frames, limited animation and stills with post moves (the fallback cut in `failure-recovery.md` becomes a style).

## 5. Multi-location continuity

- Put the main set in `location` and every other set in `locations` (`"stairwell": {...}`); a shot picks one with `"loc": "stairwell"`. Each location has its own `walls`, `plates`, `light` and `sound`.
- The continuity timeline is per shot, not per location, so wardrobe wetness, props in hand and injuries carry across locations automatically. Add a range at every location change.
- Light must agree across a cut between connected spaces (time of day, weather in the windows). Make exterior plates with the same weather as the interior windows.
- Sound: hard audio cuts at location changes by default; one bridge (J/L) only where the joke or emotion connects the spaces (`editing-sound-music.md` B1). Shortcut: `cut.py`'s bed follows the main `location.bed` and switches to its `out` level at the first `exterior` shot; per-location beds need a small change in `cut.py` (or lay the second location's ambience as foley in its clips).
