# Failure recovery: what to do when a gate fails

Generation fails often and predictably. Professionals keep one clip in 13–27 generations (`ai-film-case-studies.md` §0); a local pipeline cannot afford that at the video stage, so failures are caught at the keyframe and fixed by the cheapest move that works. This file is the decision tree, the retry budget, the fallback cut and the bookkeeping.

## 1. Evidence: one night's keyframe edits (FLAT 4B v3)

Of about 14 Kontext edits run in one overnight batch, these failed (ArcFace vs the sheet where scored):

| Shot | What was asked | What came back | Fix that worked |
|---|---|---|---|
| M_lean (×2) | Hands to lap, phone face-down, eyebrows up | Input returned unchanged (pose ignored) | Smaller concrete action, guidance 4.0, new seed; then fallback to M_up for the shot |
| E13 | "Move his arm" off her shoulder | Ignored (no-op) | Rephrased as removal: "remove the man's hand from her shoulder; show her jacket and the sofa back there" |
| E06 | Background swap + shoulder recolour + glasses fix in one pass | Reframed and **replaced Zoe** (0.29) | One change per pass: shoulder colour in code (`frames.py hue`), then Kontext asked for the doorway only |
| E07 | Outpaint a wider sofa from a grey border | **Zoomed in** instead of outpainting; no empty seat (identities fine, .55/.61) | Edge-extended, blurred canvas (`frames.py extend`) and "make the whole picture one sharp photograph without zooming in"; zoomed version kept as a fallback |
| E02 | Maya's eyes to the phone (pass 1) | Foreground fixed (0.57) but a **background figure still stared into the lens** | Second single-change pass from pass 1's output for the background figure |

Lessons, now rules: one change per pass; colour in code; edge-extend canvases, never grey borders; phrase re-poses as removals or end states; always keep a fallback frame.

## 2. Decision tree (per failure)

| Symptom (gate that caught it) | First fix | If that fails | Last resort |
|---|---|---|---|
| **Identity drift**: ArcFace < 0.50 or wrong glasses/age (Stage 8 gate) | Rebuild from an approved frame: `"crop"` a wider approved frame, or `frames.py composite` the face from the sheet, then one blend edit | Restart the chain from the approved source (chains: ≤3 passes, restart if the score drops > 0.05) | Re-stage the shot so the face is smaller or turned away (OTS, back ¾, hands) |
| **Pose or action ignored** (output ≈ input) | Smaller concrete end-state, guidance ~4.0, new seed | **Paste-up:** move the limb or prop with `frames.py composite` (rough is fine), then Kontext "blend and relight only" | Use a fallback frame (the nearest approved pose) and carry the beat with the cut or an off-screen line |
| **Person replaced / reframed** (multi-change prompt) | Split into single changes; do colour in code | Composite the approved person back in | Fallback frame |
| **Zoom instead of outpaint** | `frames.py extend` canvas, prompt "without zooming in or cropping" | Smaller extension per pass | Crop the frame tighter and give up the extra space |
| **Invented person or hand** | Add "Do not add any other people, hands or objects"; remove with a removal edit | Crop it out | Re-stage |
| **Lens-stare** in a keyframe (incl. background figures) | Single-change pass: "turn his eyes toward the woman in the foreground, not the viewer" | Crop the figure out or composite a three-quarter face | Re-stage as OTS or back ¾ |
| **Lens-stare in a clip** (Stage 9 audit) | `ltx-2-mlx retake --start S --end E` over the bad span only | Re-render with a stronger end pin (`"pin": 0.8`) from a more three-quarter keyframe | Cut before the stare; cover with a reaction or the next shot |
| **Two mouths move** to one voice | Hide the listener's mouth (mug, hand, profile) or crop them out | Render the two-shot **silent**, then lip-sync only the speaker's face crop (MuseTalk; `ai-film-case-studies.md` 2.4) | Play the line off-screen over the listener's reaction |
| **Morph, extra fingers, warping** in a clip | Retake the span | Shorter clip (fewer frames), simpler action | Freeze-frame plus post push (fallback cut, §4) |
| **Unrequested slow motion / drift** | Retime in post (`speed` > 1) | Re-render with a more physical action | Use the usable second and cut |
| **Bad TTS read** | Re-voice with different wording or speed (0.05 steps) | Split into two cues and time the gap in the edit | Make the line off-screen or cut it |
| **OOM, swap, machine freezing** | Stop the job you started (never others), let memory free, resume: scripts keep finished outputs and skip them | Lower size or use `--low-ram`; run one heavy model at a time | Move the job to a rented GPU |

## 3. Retry budget

- **Keyframe:** 3 tries per shot (counting each Kontext pass). After the third failure, **redesign the shot** (different size, angle, staging or source) rather than re-rolling seeds.
- **Clip:** 2 renders per shot, then retake spans or redesign; a third full render needs a reason in the log.
- **Whole film:** plan for about a third of keyframe edits to fail; if more than half fail, stop and revisit casting and plates (Stage 7), not the prompts.

## 4. Fallback cut (when renders run out)

A film made of approved stills is still a film:
- Each missing clip becomes its keyframe as a still with a post move: `ffmpeg -loop 1 -t 2.5 -i key/E09.png -c:v libx264 -pix_fmt yuv420p clips/E09.mp4` (with `"push": 1.06` in the shot for a slow push).
- Dialogue plays off-screen over the stills and over reactions; voice-over is free of lip-sync (`screenwriting-comedy.md` 2.5).
- Keep the room bed and foley continuous so stills read as held moments, not gaps.
- Tell the user which shots are stills; it is a legitimate style (`formats.md` §4), not a hidden defect.

## 5. Idempotent reruns and bookkeeping

- Every script keeps finished outputs and reports them as `kept`; to redo a shot, **move** its file to `key/rejected/` or `clips/rejected/` (never delete: rejects are practice material, `film-school-curriculum.md` §4.12).
- Before changing the plan, copy `bible.json`, `shots.json`, `lines.json`, `script.md` and `voice/` into `archive_vN/`.
- Scripts exit non-zero and print `MISSING`/`FAILED` lines; after every batch: `grep -E "MISSING|FAILED|SKIPPED|Traceback" *.log`.
- `python3 bible.py --check` after every edit to the bible or shot list; `faceid.py` on every new keyframe and clip; one line per try in `continuity_log.md` with the verdict and the reason.

## 6. Status report (send this to the user during long jobs)

Long jobs run in the background with a monitor; report a short table at every milestone and on request, with a firm ETA from measured per-item times:

```
| Stage | Done / total | Running now | Failed (reason) | ETA |
|---|---|---|---|---|
| Keyframes | 9/14 | E13 pass 2 (6 min each) | E06 person replaced -> split edit queued | 21:40 |
| Renders | 0/21 | waiting on KEYS_DONE | - | 01:30 (21 x ~5.5 min) |
| Cut | stand-in cut OK (42.4 s) | - | - | after renders |
```

Audit every output as it lands (identity score, eye check, performance audit) and say what failed and what you are doing about it; never report "done" for a batch that printed MISSING or FAILED.
