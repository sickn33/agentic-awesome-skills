---
name: ai-film-production
description: "Plan, generate, edit and review a 20-60 s AI short film with consistent characters on one local GPU or Apple Silicon Mac, from a one-line idea to a reviewed, delivered cut."
category: media
technologies: [ffmpeg, MLX, FLUX, LTX, Kokoro, insightface]
risk: critical
source: "https://github.com/nileshkr9919/ai-film-production/tree/2f1057f3559174690b851f3191b724e98d46d197"
source_repo: nileshkr9919/ai-film-production
source_type: official
date_added: "2026-12-23"
author: nileshkr9919
license: MIT
license_source: "https://github.com/nileshkr9919/ai-film-production/blob/2f1057f3559174690b851f3191b724e98d46d197/LICENSE"
tags: [film, video, ai-video, short-film, screenwriting, cinematography, character-consistency, editing]
---

# AI film production

## Overview

Make a short film the way a film school would grade it, with tools that generate stills, ≤5-second video clips and synthetic voices. The method is film-school craft (story, performance, camera, edit, sound) adapted to what generative models can and cannot do, plus a production discipline that keeps characters, sets and props consistent across shots.

It was learned by making a 21-shot vertical sitcom episode (the worked example in `examples/flat4b/`) and seven 20–30 s micro-films on a 24 GB Apple Silicon Mac, and from about 250 sources: film-school syllabi and grading criteria (NFTS, AFI, USC, NYU, FTII, FAMU and others), drama-school curricula (NSD, RADA, Juilliard, Yale and others), practitioners' own accounts, and published AI-film breakdowns. The scripts run on Apple Silicon (MLX); CUDA users swap two commands (`references/tools-and-gotchas.md`, last section).

Compared with `film-crew` (prompt planning and clip diagnosis for hosted or local video models), this skill covers the whole production: bible, casting, keyframes, an ArcFace identity gate on every frame and clip, voices, the edit, a rubric-scored cold screening and delivery.

**Where the files are.** This catalog entry contains `SKILL.md`, the `references/` folder and the upstream `LICENSE`. The Python scripts (`scripts/*.py`), the `templates/` and the worked example `examples/flat4b/` are not part of this bundle: they live in the upstream repository [nileshkr9919/ai-film-production](https://github.com/nileshkr9919/ai-film-production/tree/2f1057f3559174690b851f3191b724e98d46d197). Every `scripts/...`, `templates/...` or `examples/...` path below and in `references/` refers to that repository. Install it as described in Prerequisites before running any stage that calls a script.

## When to Use

- Use for a request to write, plan, storyboard, cast, design, shoot (generate), voice, edit, review, deliver or improve an AI short film, scene or episode: an AI reel, micro-sitcom episode, vertical micro-drama, 20–60 s narrative short, ad or wordless film.
- Use for shot lists, character consistency, lip-sync and keyframes, and for work with Sora, Veo, Kling, Runway, LTX or FLUX.
- Use for questions about screenwriting, comedy, cinematography, acting/performance direction, editing, sound, music or continuity in AI video; the craft references apply to any video model.
- Use `film-crew` instead when the user only wants model-ready prompts for a few clips, not a produced and reviewed film.

## Prerequisites

- **Craft-only use** (writing, shot design, review, questions) needs nothing but this skill and its `references/`.
- **Production use** runs the upstream scripts. Ask the user before downloading or installing anything, then either:
  - review a pinned copy first (recommended):

    ```bash
    git clone --quiet --no-checkout https://github.com/nileshkr9919/ai-film-production.git "$REVIEW_DIR/ai-film-production"
    git -C "$REVIEW_DIR/ai-film-production" checkout --quiet 2f1057f3559174690b851f3191b724e98d46d197
    test "$(git -C "$REVIEW_DIR/ai-film-production" rev-parse HEAD:scripts)" = '41a63454185d99f4211da363410d535c25c72087' && echo TREE-OK
    ```

    Stop if `TREE-OK` is not printed. Read every file in `scripts/` before copying the folder into the agent's skills directory; or
  - install the upstream skill with the skills CLI, which tracks the moving default branch rather than this pin: `npx skills add nileshkr9919/ai-film-production`.
- Scripts target Python 3.12, [uv](https://github.com/astral-sh/uv) and ffmpeg (with `zoompan`, `minterpolate`, `loudnorm`, `ebur128`) on Apple Silicon (MLX). Exact commands per script are in `references/tools-and-gotchas.md`; CUDA equivalents are listed there but untested.
- Local models, downloaded from Hugging Face on first use: FLUX.1 Kontext [dev] via mflux (keyframes), LTX-2.5 via ltx-2-mlx (video; the weights are gated, so the user must accept the LTX licence with a Hugging Face account), Kokoro (voices), insightface `buffalo_l` (identity gate). FLUX.1 [dev] and `buffalo_l` are licensed for non-commercial use only; check the licence table in the upstream README before any commercial use.
- Hosted image or video services (Sora, Veo, Kling, Runway, others) are optional alternatives; they need the user's own account, send prompts and images to that provider, and may cost money. Use them only when the user chooses to.

## First principles (why every rule below exists)

Where the top film schools converge; each is sourced in `references/film-school-curriculum.md` §2.

1. **Intent before technique.** A choice is only right or wrong relative to the effect it is meant to have. Write the intent first; judge everything against it.
2. **Behaviour carries story; words are the last resort.** It must play with the sound off (most feeds are muted).
3. **No arbitrary decision.** Every shot has one statable job.
4. **The audience always knows where they are and who looks at whom.** In AI work this includes identity: the same face, wardrobe, set and props in every shot.
5. **Drama is anticipation.** Hold an open question; deliver exposition only inside tension.
6. **Performance is behaviour under given circumstances, with a want.** Direct actions and causes, never moods.
7. **Meaning is made between shots.** The reaction shot often carries the scene.
8. **Time is a material.** A held reaction is a choice, not dead air.
9. **Sound is half the picture.** Music is used once, with intent.
10. **Space and objects tell character** at no cost in screen time.
11. **Constraint is the teacher.** The 5-second clip limit is a design constraint, not an excuse.
12. **Work is finished in the screening room.** Only a cold viewer can measure the gap between intent and result.

## Reference map (read the section before doing the stage)

| File | Use it for |
|---|---|
| `references/film-school-curriculum.md` | What schools teach and in what order (§1), first principles (§2), **the 14-criterion rubric and review procedure (§3)**, practice exercises (§4) |
| `references/screenwriting-comedy.md` | Story theory compressed to 45 s (§1), sitcom and short-film case studies (§2), platform data (§3), **45-s script checklist (§4)** |
| `references/formats.md` | Beat templates for comedy, drama, horror, ads, wordless and music-led films; the sound-first path; 16:9/1:1/4:5 sizes, safe zones and close-up budgets; stylised looks; multi-location continuity |
| `references/acting-directing.md` | Acting systems translated into prompts (§2), screen and comedy acting (§3), **performance direction template, before/after prompts, negative bank (§4)**, **performance audit (§5)** |
| `references/cinematography.md` | Theory with mechanisms (A), DP case studies (B), vertical 9:16 (C), what AI can express (D), **shot design checklist (E)** |
| `references/casting-and-plates.md` | **Character sheets, set plates, the self-consistency gate and freezing approved assets** |
| `references/editing-sound-music.md` | Murch, Kuleshov, conversation timing, sound density (A), editor/sound case studies (B), subtitles and loudness (C), **numbers table (D)**, **edit/sound checklist (E)** |
| `references/music-and-delivery.md` | ACE-Step score, cutting to bars, cover frame, per-platform caption/AI-label checklist, SRT, **final QC** |
| `references/ai-film-case-studies.md` | How AI films are actually made and what they discard (§1), problem → fix techniques (§2), character LoRA status (§3), audience and platform rules (§4) |
| `references/failure-recovery.md` | **Decision tree per failure**, retry budget, fallback cut, idempotent reruns, status-table template |
| `references/tools-and-gotchas.md` | Exact commands, measured timings and failure modes for every tool; CUDA equivalents |
| `references/schema.md` | **Every field of bible.json, shots.json and lines.json**: type, which script reads it, default |
| `references/review-briefs.md` | The prompts for the independent script, DP/editor, planner and screening reviewers |

## How It Works: the pipeline

Each stage has a deliverable and a gate. Do not start a stage until the previous gate passes. Long jobs run in the background with a monitor; report the status table from `failure-recovery.md` §6 with ETAs, and audit every output as it lands. Every script prints a summary and exits non-zero when something is MISSING or FAILED: never report a batch as done without reading it. The scripts named below (`new_project.py`, `bible.py`, `voices.py`, `frames.py`, `kontext.py`, `render.py`, `faceid.py`, `cut.py`) come from the upstream repository (see Prerequisites); they are not in this bundle.

### Stage 0: Machine and project
Check free memory and disk, which models are present, and that only one heavy model runs at a time (keyframe editor and video model cannot share 24 GB). Read `tools-and-gotchas.md` and the README's model licences. Create the project: `python3 scripts/new_project.py <dir> "<logline>"` (upstream script; folders, templates, script skeleton, a copy of every script). Stop nothing you did not start.

### Stage 1: Intent, synopsis, format
Fill the top of `script.md`: two lines of **Intent** (the effect on the viewer) and two of **Synopsis** (what we see), as USC requires before any screening; the theme in one line; the dramatic question; the value turn; for a series, the engine (what repeats every episode). Pick the **format** and its beat template, aspect and runtime (`formats.md`). Set a **word budget**: ≤60 words per 45 s (≈1.3 words/s, about half a natural speech rate). This is a house rule inspired by NFTS *Without Words*' cap of about 100 words, which states no film length. Wordless formats have a budget of 0.
**Gate:** the intent names a specific effect, not a genre.

### Stage 2: Script
Write beats with a value turn (McKee), "but/therefore" causality (Parker and Stone), and for comedy the game of the scene, comic opposites and a rule of three whose first two beats match in framing, length and rhythm (`screenwriting-comedy.md` §1). Hook in frame 1, an open question by 3 s, a false win late, the turn, and an ending on an image or a silent reaction. Write lines for TTS: short, stressed word last, no fragments or laughs the voice can't perform. Put the dialogue in `lines.json` (`schema.md`).
**Gate:** passes `screenwriting-comedy.md` §4 (or the format's template) and plays muted (tell it as a silent film first).

### Stage 3: Production bible
`bible.json`: logline, intent, synopsis, theme, dramatic question, tone and its one allowed exception (`tone_exception`); each character's fixed features, wardrobe, place, screen side, arc, want, voice, Laban **home effort** and **smile ceiling** (both compiled into every prompt) and camera relationship (human-only); each location's layout, line of action, light, sound, room-tone `bed` and a `walls` entry per reverse; props; a **continuity timeline** (state of every prop, wardrobe wetness, phone, glasses per shot range; ranges never overlap); a decisions log. Prompts are compiled from the bible (`bible.py`), never hand-typed per shot. Full field list: `schema.md`; a real example: `examples/flat4b/` (upstream).
**Gate:** `python3 bible.py --check` exits 0: no unknown keys, every source exists earlier in the shot order, every character exists, every non-aux shot resolves to a continuity state or is listed in `continuity_none`, the word count is within budget (a warning otherwise).

### Stage 4: Design (shots, performance, sound, music)
- **Shots:** fill `shots.json` (id, who, size, lens *and* camera distance, angle, staging and screen side, wall, job, duration) and check it against `cinematography.md` Part E: a master that shows geography, fixed screen sides, size tightening with tension, a close-up budget (**≤2 tight close-ups and 1 extreme close-up per 45 s** in 9:16; other aspects in `formats.md`), depth staging for 9:16, the comedy master for disproofs and reactions, locked-off camera with any push/pull done in post.
- **Performance:** one direction line per shot from `acting-directing.md` §4.4: cause, objective verb, activity (busy hands), effort, eyes (target, blinks), status, size, hold, line delivery. One action plus one reaction per ≤5 s clip. Listener stillness. Smiles only where the smile is the beat (`"smile": true`).
- **Sound and music:** bed (`location.bed`), foley list (≤2 synced sources), off-screen events, J/L cuts, the one music cue (`"music": "in"` / `"cut"`) and how it hard-outs (`editing-sound-music.md`; tempo and bars in `music-and-delivery.md`).
- **Runtime math:** sum the planned durations and every cue's length against the clip limit and `bible.runtime`.
**Gate:** every shot has a job; runtime fits; no voice cue exceeds a clip.

### Stage 5: Independent review (before any generation)
Run the **script editor** and **DP/editor** reviewers in parallel, then the **planner** on both reports (`review-briefs.md`). Reviewers see the files, not your reasoning. They also score the paper film on the rubric criteria that can be judged on paper (C1–C5, C8, C11, C13, C14). Show the user the final dialogue and shot list; archive the previous plan (`archive_vN/`) before changing files. Any deliberate direct address must be in `bible.decisions` by now.
**Gate:** the planner's plan is applied to the bible, script, lines and shot list; `bible.py --check` passes again; stale queued work is stopped.

### Stage 6: Voices
`voices.py` (Kokoro) reads `lines.json` and writes per cue a lip-sync wav (on-screen lines only), a mix wav (everything heard) and a JSON of line timings. **Within a cue, lines are 0.15 s apart only; every beat of 0.7 s or more lives in the edit as a separate cue** (conversation research: gaps ≥0.7 s signal trouble, which is the comic beat). Deadpan speed 0.9–0.95. Timing is the whole TTS performance. Wordless films skip this stage (`formats.md` §2).
**Gate:** every cue's length fits its clip; play the whole dialogue track once end to end.

### Stage 7: Casting and plates
Make each character's sheet set (front, ¾ left, ¾ right, profile, per outfit; neutral expression; flat light) and one empty plate per reverse wall and lighting state, by any route (local FLUX.1 or FLUX.2 klein via mflux, or a hosted image model). Score the views against each other with ArcFace (every pair ≥ 0.6; different characters < 0.3). Show the user. `casting-and-plates.md` has the specs and routes.
**Gate:** the user approves every sheet and plate; `python3 bible.py --freeze` records their hashes, and `--check` fails from then on if any approved asset changes.

### Stage 8: Keyframes
Every keyframe is an operation on an approved image (`kontext.py`): `from` (copy), `crop` (close-ups from approved wides), or `edit` (one FLUX Kontext change per pass, phrased as something the editor is good at: remove, replace background, recolour, blend). Deterministic surgery runs in code (`frames.py`): composite a real face in, edge-extend a canvas before outpainting (never grey borders), HSV colour shifts, explicit `mirror`. **Chain at most 3 single-change passes from an approved frame; re-score ArcFace after each; if the score drops by more than 0.05, restart from the approved source.** Move superseded frames to `key/rejected/` before a pass. Failures: `failure-recovery.md` (3 tries per shot, then redesign the shot).
**Gate (every frame):** `faceid.py key/<ID>.png` PASSES (every expected face ≥ 0.50, no stranger, no unexpected character) **and** an eye check: glasses, wardrobe, props in the bible's state, screen side, nobody looking into the lens (including background figures), the right wall, no invented people or hands. Log PASS/FAIL with the reason in `continuity_log.md`; a new failure mode becomes a rule in `tools-and-gotchas.md`.

### Stage 9: Video
`render.py` in priority order: full-quality mode with the negative prompt (it is what makes "never look at the camera" enforceable). Lip-sync clips have one speaking face; render a speed test first and give a firm ETA. Retake bad spans instead of whole shots where the tool allows it.
**Gate (every clip):** `faceid.py clips/<ID>.mp4` PASSES; the performance audit (`acting-directing.md` §5: nameable verb, visible cause, eyes, mouth, hands, size, one beat per clip, stillness after the beat); anatomy, morphing and extra people frame by frame; lip-sync on the right mouth.

### Stage 10: Edit
Build the cut in code (`cut.py`): trims from the line timings; dialogue laid from the clean voice files (not clip audio) so off-screen lines and J/L cuts work; post push-ins, punch-ins and retimes; per-shot grade along the colour arc; per-line subtitles burned in (Netflix timing: ≥20 frames, 0.5 s after the words, 2-frame gaps, platform safe zones) and written to `out/episode.srt`; the room-tone bed; foley; one music cue that hard-outs over room tone; −14 LUFS. Test the cut with stand-in clips at exact lengths before renders finish (`CLIPS=<dir>`).
**Gate:** `editing-sound-music.md` Part E checklist (blink audit and cloth layer are manual); runtime inside `bible.runtime`.

### Stage 11: Screening
A **cold reviewer** (a fresh agent that has not read the script) runs the rubric procedure in `film-school-curriculum.md` §3 (brief 4 in `review-briefs.md`): reads only the Intent and Synopsis, watches once with sound, once muted, steps frame by frame, writes its own synopsis, then scores C1–C14 with timecoded evidence. Answer with a crit-on-crit (agree/disagree per note, the change you will make), fix, re-screen with a new cold reviewer.
**Gate to publish:** **C4 (space, eyelines, identity) and C12 (finish) ≥ 4; every other criterion ≥ 3; mean ≥ 3.5.**

### Stage 12: Delivery
Final QC, cover frame, caption, hashtags and the platform's AI label (`music-and-delivery.md` §3–5): loudness checked with `ebur128`, watched on two phones, a private upload checked. Then show the user the cut, the scores and the QC list.

### Stage 13: Learn
Append what failed and what fixed it to the project's continuity log, and promote general lessons into this skill's references. Keep rejected renders: they are material for practice exercises.

## Non-negotiable rules (each one cost hours when broken)

- **No lens contact**, in any frame, including small background figures. Singles are three-quarter, eyes on a named off-screen target. If a project deliberately wants direct address, record it in `bible.decisions` before Stage 5; never improvised.
- One speaking face per lip-sync clip; other speakers are off-screen in the mix, listeners hide their mouths behind business (a mug).
- Never prompt camera moves or slow motion; prompt "locked-off camera" and do moves and retimes in post.
- Never describe a character the image tool hasn't seen; composite or crop approved faces.
- Any seat or space visible behind a character must hold whoever occupies it in the bible, or be cropped out.
- Runtime math before anything renders.
- Reviews before renders; a cold screening before the user sees it.
- Nothing is skipped silently: read every script's summary; a missing file is a failure, not a warning.
- The platform's AI label on every photoreal post.

## Time budget (24 GB Apple Silicon, measured)

| Step | Time |
|---|---|
| Voices for an episode | ~1 min |
| One keyframe edit (704×1280, 28 steps) | 6–7 min with free memory; ~16 min under swap |
| One 4 s lip-sync clip, fast mode | ~5.5 min; full quality is slower (measure first) |
| Test cut with stand-ins | ~1 min |

A 20-shot episode is roughly 2–3 h of keyframes and 2–4 h of renders; plan retries for about a third of keyframe edits. Review, research and casting timings: `tools-and-gotchas.md`.

## Files

All of the following are in the upstream repository, not in this bundle:

- `scripts/`: `new_project.py` (scaffold), `bible.py` (prompt compiler, `--check` gate, `--freeze`), `voices.py` (lines.json → TTS), `frames.py` (crop, composite, extend, hue, mirror, fit), `kontext.py` (keyframes: from/crop/edit/mirror), `render.py` (video, priority order), `faceid.py` (identity gate), `cut.py` (the edit, SRT). Every script has `--help`.
- `templates/`: minimal `bible.json`, `shots.json`, `lines.json` (every supported field present), `script.md`, `continuity_log.md`.
- `examples/flat4b/`: the full worked example (bible, 21-shot list, dialogue, continuity log). Its dialogue is 63 words, over the 60-word budget; `bible.py --check` flags it.
- A project folder: `bible.json`, `shots.json`, `lines.json`, `script.md`, the scripts, `sheets/`, `plates/`, `voice/`, `key/` (+ `key/rejected/`), `clips/`, `subs/`, `out/`, `continuity_log.md`, `archive_vN/`.

## Examples

Illustrative, not a measured test:

```text
User request: Make a 45-second vertical sitcom episode about three flatmates on a rainy night, one of whom keeps stating house rules the others disprove.
Inputs: a one-line logline; a 24 GB Apple Silicon Mac with the upstream scripts and local models installed.
Expected result: script.md with Intent and Synopsis, bible.json that passes `bible.py --check`, a reviewed shots.json, approved character sheets and plates, keyframes and clips that each pass `faceid.py`, out/episode.mp4 with burned subtitles and out/episode.srt at -14 LUFS, and a cold-screening scorecard meeting the publish gate (C4 and C12 >= 4, others >= 3, mean >= 3.5).
```

```text
User request: Review my 30-second AI short before I post it.
Inputs: the cut, plus its intent and synopsis in two lines each.
Expected result: a cold-reviewer report following references/film-school-curriculum.md §3: the reviewer's own synopsis, C1-C14 scores with timecoded evidence, and the fixes needed to reach the publish gate. No scripts needed.
```

## Limitations

- Tested on one machine (24 GB Apple Silicon) with one sitcom episode and seven micro-films. Timings will differ elsewhere; the CUDA swaps are documented but untested.
- AI performances still need retakes: plan for about a third of keyframe edits and some clips to fail the gates (`references/failure-recovery.md`).
- An ArcFace score is necessary, not sufficient: a passing frame can still have wrong glasses or an aged face. Always eye-check.
- Some sources could only be read through search snippets or secondary copies; they are marked in the references and should be checked before being quoted. Platform AI-label steps must be confirmed in the apps.
- This bundle does not include the scripts. Without the upstream repository the agent can do the craft stages (script, bible, shot design, reviews, screening) but not generate, gate or cut media.

## Safety and side effects

- Production stages run local scripts that write files inside the project folder (images, audio, video, JSON, logs) and run long GPU jobs. Superseded frames are moved to `key/rejected/`, not deleted. The skill tells the agent to stop only processes it started.
- Local generation sends no project data off the machine. Model weights are downloaded from Hugging Face on first use. Hosted image or video services are optional and send prompts and images to that provider under the user's own account; use them only with the user's consent.
- Ask before downloading, installing or running the upstream scripts; review the pinned commit first.
- Model licences differ from the skill's MIT licence: FLUX.1 [dev] and insightface `buffalo_l` weights are non-commercial; LTX-2.x has a revenue threshold. Check the upstream README's licence table before commercial use.
- Label AI-generated content wherever the platform requires it.

## Sources and related skills

- Upstream: [nileshkr9919/ai-film-production](https://github.com/nileshkr9919/ai-film-production), pinned at `2f1057f3559174690b851f3191b724e98d46d197`, MIT licence (retained as `LICENSE` in this folder).
- Model and tool sources and their licences: upstream `README.md` and `references/tools-and-gotchas.md`.
- Related skills: `film-crew` (prompt planning and clip diagnosis), `ffmpeg` skills for finishing, `video-delivery-specs` for platform specs.
