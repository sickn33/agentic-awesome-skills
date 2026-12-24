# Review briefs: script editor, DP/editor, planner

Run these three reviews **after the bible and shot list exist and before any keyframe or render**. They are independent readers, so they must not see your reasoning, only the files. Run the two reviewers in parallel, then the planner on both reports.

## Why this stage exists (evidence)

On the FLAT 4B example (episode 1, `examples/flat4b/`), both reviews ran after a draft shot list had already been "designed by a DP-minded pass". Together they caught:

- **Runtime 75 s, not 50.** Three dialogue clips (5.4–5.6 s) were longer than the ~5 s video clip limit, so the cut would have chopped the ends off lines ("…goes wrong", "…slides", "…too much").
- **The title gag was never on screen.** No frame showed the empty middle seat the episode is named after.
- **Background contradictions.** An empty sofa behind Maya while Kabir sat on it; an empty armchair by the door while Maya sat in it; a character missing from beside another in a close-up base frame.
- **The theme broke in the middle.** The character who preaches "asking" also noticed, so asking-vs-noticing collapsed.
- **A weak button.** The ending was a soft flirt, and the "noticer" asked a question, contradicting himself.
- **Two-face lip-sync.** One clip had two speakers; audio-to-video models move the wrong mouth.
- **A lens-staring source frame** used as the base for a close-up (found by the planner, missed by both reviewers).
- **A mirrored base frame** that swapped the window and tree sides against the rest of the coverage (also the planner).
- **A music file that was never generated**, which the edit script skipped silently (the planner).

Each of these would have cost one to several hours of rendering and a re-cut.

## Brief 1: Script editor

> You are a script editor for a {format, e.g. "45-second vertical 9:16 single-camera sitcom episode"}. Read `{project}/script.md`, `bible.json`, `lines.json` (the dialogue) and `shots.json`. The pipeline is AI: each shot is a ≤5 s generated clip, dialogue is TTS, and there is one speaking face per lip-sync clip. Review the screenplay and characters, not the camera.
>
> Assess, ranked by impact:
> 1. **Theme coherence.** State the theme in one line. Does any character's action contradict it? Does the right character carry it?
> 2. **Character logic and arcs.** For each character: want, flaw, the moment the theme tests them, what changes. Does any line betray the character (e.g. "the noticer" asking a question)?
> 3. **Joke and button structure.** Where is the setup, the turn, the payoff? Is there an escalation of three? Does the ending land on a reaction? Who gets the last word, and did they earn it?
> 4. **Economy.** Cut any line a look can carry. Off-screen lines over reactions are cheap and strong.
> 5. **Hook.** What happens in the first 3 s? A line, not scenery.
> 6. **TTS-friendliness.** Fragments, nicknames, interjections and laughs that TTS can't perform.
> 7. **Series engine.** What repeats each episode so the audience knows the game?
>
> Return: ranked findings (problem → why it matters → exact fix), then the full revised dialogue as a table (shot, speaker, line, on/off-screen), and a one-paragraph series engine. ≤1200 words.

## Brief 2: DP and editor

> You are a DP and an editor reviewing an AI-generated {format} before rendering. Read `script.md`, `shots.json`, `bible.json`, `lines.json`, `continuity_log.md`, `cut.py`, and **look at every keyframe image** in `key/` and the source frames they come from. Also measure the dialogue wavs (`ffprobe`) and run the numbers through the edit script's trim math.
>
> Constraints of the pipeline: clips ≤ ~5 s; dialogue is audio-to-video lip-sync from the wav, so clip length = wav length; one speaking face per lip-sync clip is safest; generated camera moves warp faces; "slow motion" prompts are unreliable; frontal faces with eyes near the lens read as talking to camera.
>
> Assess, ranked by impact:
> 1. **Runtime math.** Sum of trimmed shots vs the target. Any wav longer than the clip limit?
> 2. **Does the picture show the premise?** Is the title gag or central image actually in a frame?
> 3. **Background continuity.** For every keyframe: is anyone missing from a seat they occupy? Props in the wrong state for the beat? The correct wall behind each reverse?
> 4. **Lip-sync risk.** Two faces in a dialogue clip? Whose mouth could move?
> 5. **Camera moves and speed.** Which moves must move to post (push/pull/punch-in, retime)?
> 6. **Reactions and landings.** Is every gag followed by a silent reaction shot?
> 7. **Jump cuts.** Same framing from the same base cut back to back?
> 8. **Eyelines.** Anyone looking into the lens, above the other character's head, or toward the wrong side?
> 9. **Light and colour match** between shots (hue of key furniture, wardrobe colours, exterior vs interior exposure, warm/cool arc).
> 10. **Wardrobe and props** against the bible (glasses frames, wetness, who holds what).
> 11. **Audio and subtitles.** Line wrapping vs frame width, safe zones, per-line timing, room tone, foley list, J/L cut opportunities.
> 12. **The ending's length** after the punchline.
>
> Return: ranked findings with exact fixes, then a revised shot table (id, size/lens, angle, move, duration, beat). Say what you could not check. ≤1500 words.

## Brief 3: Planner (line producer + director)

> You are the line producer and director planning the final revision. Two independent reviews are pasted below. Read the project files to ground every decision. Produce ONE integrated, executable plan. Resolve conflicts between the reviews explicitly (e.g. one reviewer timed the old dialogue; the other rewrote it: adopt the new dialogue and re-derive the timing).
>
> Pipeline facts: {keyframe tool and its learned rules; video tool, its modes and speed; TTS; which keyframes are already approved; what is being generated now; target runtime and platform}.
>
> Deliver (≤1200 words):
> - A. Final dialogue (shot, speaker, line, on/off-screen, estimated seconds).
> - B. Final shot list: id, who, size/lens/angle, staging and screen direction, keyframe source and action (KEEP / EDIT from X with the change / CROP from X / NEW composite), video mode (lip-sync with which wav, or image-to-video), post (push %, retime), duration. Mark which existing keyframes are kept or discarded.
> - C. Bible changes (arcs, continuity timeline per shot, tone exceptions, relationship decisions).
> - D. Pipeline changes as concrete tasks.
> - E. Execution order for one GPU, with time estimates, and the three biggest risks with mitigations.
> Also look for things both reviewers missed (lens-staring or mirrored source frames, missing files the scripts would silently skip).

## After the plan

- Show the user the final dialogue and shot list before executing.
- Stop any queued render that would use the old plan; let a running keyframe finish if the GPU would otherwise sit idle.
- Archive the old plan files (`archive_vN/`) and old voice files before regenerating.

## Brief 4: Screening reviewer (Stage 11, after the cut)

Use a **fresh** agent that has not read the script, the bible or any review. Give it only the Intent and Synopsis (two lines each), the video path, and the rubric. This mirrors USC's personal critique and NFTS's external reviewer: only a cold viewer can measure the gap between intent and result.

> You are an external reviewer at a film school's end-of-term screening. Read `references/film-school-curriculum.md` §3 (procedure and rubric) and `references/acting-directing.md` §5 (performance audit). The maker's Intent and Synopsis are below; nothing else about the film is available to you.
>
> 1. Extract frames with ffmpeg (every 0.5 s, plus every cut) and the audio. Watch it once in order with sound (read the frames in sequence and listen via the waveform/subtitle timings), once **muted** (frames only), then step through cut points frame by frame.
> 2. Before scoring, write your own two-line synopsis of what you saw.
> 3. Score C1–C14 from 1 to 5, each with one line of evidence (timecode or frame). Pass to publish = C4 and C12 ≥ 4, every other criterion ≥ 3, mean ≥ 3.5.
> 4. List the five changes that would raise the score most, cheapest first, and say which need re-generation versus edit-only fixes.
>
> Intent: {…}  Synopsis: {…}  Video: {path}
>
> Return the synopsis, the score table, the gate verdict and the five changes. ≤900 words.

Then the maker writes the **crit-on-crit**: for each of the five changes, agree or disagree with a reason, and the change that will be made. Re-screen after fixes with a new cold reviewer.
