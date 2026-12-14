# motion-assets

## Choose models by capability

| You need | The model must support | Notes |
| --- | --- | --- |
| A clip that ends on a planned frame | Start frame **and** end frame | Essential for chained scroll films, head turns and loops |
| A seamless loop | Start = end frame | Then check with `loop_check.py`; models rarely land exactly |
| A pose or expression change on the same character | Image editing that holds framing | Compare to the source at full size: only the edited part may change |
| A transparent subject | Nothing special: shoot on a key plate | See `alpha-cutout`. A few image models return real alpha; video models do not |
| Wider artwork | Outpainting | It re-renders the original area: paste it back (`paste_back.py`) |
| Sharpness | Native resolution | Never upscale a clip and call it 1080p; encode what the model returned |

Observed while building with these models in 2026 (check current docs; behaviour changes):

- Video models drift a flat background colour within a single clip (pure magenta came back pale pink); key per frame.
- Models change small details mid-clip (a black cap turned green late in a serve). Watch the whole clip, not the first and last frames.
- Some higher resolutions and quality modes are gated by subscription plan. A rejected submission usually costs nothing: test the cheapest request that proves access.
- Rate limits are tight on many plans: two or three video jobs in flight. Submit in small batches and resubmit only the job that returned 429 once others finish.
- A "server not responding" error does not always mean no job was created. List recent jobs before resubmitting, or you pay twice.
- A request can come back as a suggested preset instead of a job; decline the preset and resubmit.

## One look across every asset

- Write a **style preamble** (medium, palette, light, lens, texture) once and prepend it byte-for-byte to every image prompt.
- Make one **hero still** first, approve it, then pass it as the style reference to every later image.
- Use **one video model for a whole chain** of clips. Each model has its own motion, colour and grain; switching mid-film shows as a style jump at the seam.

## Generation order

1. Stills: hero, then keyframes (every start and end frame of every clip), then supporting images. Review them side by side before any video.
2. Clips, each anchored on approved stills. For chains, anchor each clip's start on the **exact extracted last frame** of the previous clip, not on the still, so colour drift does not accumulate as a jump.
3. Check every clip: `loop_check.py` for loops, `scroll-film/scripts/prep.py seams` for chains, the whole clip by eye for detail drift.

Clip prompts that behave:

- Name the camera: "locked-off camera" or the exact move ("slow push in, no rotation").
- Name what must not move: "the body, background and lighting stay perfectly still".
- For loops: "constant, even motion; no slowing down at the end". Models ease to a stop by default, which hitches every loop. `loop_check.py` reports it.
- Repeat the plate colour for anything that will be keyed.

## Fixing instead of regenerating

| Problem | Fix |
| --- | --- |
| Loop jumps slightly | `loop_check.py clip.mp4 --fix loop.mp4` cuts at the best loop point; add `--blend 6` to cross-fade small drift |
| Loop jumps a lot (over ~8) | Regenerate with start = end frame and the constant-motion wording |
| Outpaint softened the subject | `paste_back.py original.png extended.png out.png` |
| Seam between chained clips | Regenerate the later clip from the extracted last frame of the earlier one |
| One detail changes colour mid-clip | Recolour that hue in post if it is isolated; otherwise regenerate |

## Log everything

Every generation goes in `prompts/asset-prompts.md` (and machine-readable in a JSONL log): the asset name, model, exact prompt, input images, settings, job id, cost, and which output was kept. It is the only way to regenerate one asset months later in the same style, and the honest record of what was AI-generated.

## Examples

For three product views, approve one reference frame first. Record its dimensions, provenance and reuse terms before requesting variants.
