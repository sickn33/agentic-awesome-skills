# Casting and plates (Stage 7)

Every keyframe in this pipeline is an **edit of an approved image**, never a fresh generation of a face. So the cast and the sets are made once, approved by the user, frozen, and then only cropped, composited and edited. This is the AI version of casting and a recce: micro-drama studios call the role "AI asset curator" and build reference images of characters, costumes and scenes before any shot is prompted (`ai-film-case-studies.md` §1, MIT Technology Review); TheWrap's AI micro-drama failed on exactly the two things this stage prevents: "intense staring" and furniture and walls shifting between shots.

**Deliverables:** `sheets/<character>.png` plus views, `sheets/set.png`, `plates/<wall>.png` per reverse (and per lighting state), all listed in `bible.json`, approved by the user, and frozen with `python3 bible.py --freeze`.

## 1. Character sheets

One sheet set per character, **per outfit**:

| View | Why | Spec |
|---|---|---|
| Front | Identity reference for ArcFace and for every composite | Neutral expression (mouth closed, no smile, eyes level: the "neutral mask" of `acting-directing.md` 2.8), head and shoulders to mid-chest |
| ¾ left, ¾ right | Singles are always three-quarter (a frontal face reads as talking to camera in LTX) | Same framing and light; eyes looking past the lens toward the side they face in the bible |
| Profile | Two-shots, OTS, reverses | Same light |
| Full body (optional) | Wardrobe, shoes, posture, home effort | Standing, arms relaxed |

Rules for every view:
- **Flat, even light** (overcast or a large soft source, no coloured gels, no rim). Scene light is added later by edits; light baked into a sheet travels into every shot.
- Plain mid-grey or neutral background, so composites cut cleanly.
- The bible's `fixed` and `wardrobe` text, word for word, in the generation prompt. Distinctive, cheap-to-check features help the gate and the eye check: glasses frame shape, a scar, earrings, a specific colour.
- Same age, same hair, same marks in every view. Generate all views of a character in one session with the same seed family.
- No celebrity likeness and no real private person; the README's licence and labelling notes apply.

## 2. Generation routes (pick one; none is "the" route)

| Route | Command / tool | Notes |
|---|---|---|
| Local FLUX.1 schnell or dev | `uvx --from mflux mflux-generate --model schnell --steps 4 --prompt "..." --width 704 --height 1280 --seed N --output sheets/maya.png` | schnell is Apache-2.0; dev is non-commercial (README licence table). Generate the front view, then derive the other views with Kontext edits ("turn her head to a three-quarter view toward the right edge; keep everything else the same") |
| Local FLUX.2 klein via mflux | `mflux-generate-flux2` for the front view; `mflux-generate-flux2-edit --image-paths front.png ...` for views from the front (multi-reference) | klein 4B is Apache-2.0, 9B is non-commercial; faster than Kontext (`ai-film-case-studies.md` §3.2) |
| Hosted image model | Codex image generation, or any hosted model that accepts a reference image | Fast (~1 min a sheet with Codex) but credit-capped: make every sheet in one sitting. Check its terms for commercial use and labelling |
| A real person | Photos of a consenting actor | Strongest identity; written consent for AI use is required |

Whatever the route, the sheet is only a candidate until it passes the gate below.

## 3. Self-consistency gate (per character)

1. Put the views in the bible (`sheet` + `views`).
2. Score every view against every other view with ArcFace (`faceid.py` on each view file prints its best match and score; or a two-line script over `insightface`). **Every pair ≥ 0.6** (stricter than the 0.50 shot gate, because every later frame inherits the sheet's drift). Front vs profile scores lower; if the profile is the only pair under 0.6, keep it out of `views` and use it only by eye.
3. Cross-check characters: any two **different** characters must score < 0.3, or the gate cannot tell them apart. Change hair, age or face shape until they separate.
4. Eye check: same glasses, earrings, freckles, hair parting in every view; no extra fingers; neutral mouth.

Log the scores in `continuity_log.md` (Casting table).

## 4. Plates (the set, empty)

One **empty plate per reverse wall** of every location, at the project's W×H, with the bible's light:

- **Why empty:** a seat that shows in a frame must hold whoever occupies it in the bible, or be cropped out (the FLAT 4B reviewers caught an empty sofa behind Maya while Kabir sat on it). Plates plus composites make that controllable.
- **Walls:** for a two-hander, at least the wall seen behind A in A's singles and the wall seen behind B in B's singles. Name them in `location.walls` (the text the prompt compiler appends) and point `location.plates` at the files. One wide master plate that shows the geography.
- **Lighting states:** if the light changes in the story (day → night, lamp on → off, rain → clear), make one plate per state per wall. Name them `plates/door_night.png` etc. and track the state in the continuity timeline.
- **Exteriors:** one plate per exterior angle used, with the same time of day and weather as the interiors' windows.
- Generate the wide first, then derive each wall by a Kontext background swap or an outpaint from the wide, so the furniture and palette match.

## 5. Building a shot from plates and sheets

`frames.py` does the deterministic part (see `scripts/frames.py --help`):

1. `frames.py fit` the plate to W×H if needed.
2. `frames.py composite SHOT_comp plates/door.png sheets/maya_34r.png x y w h --at X Y --feather 24` pastes the character (head and shoulders or body) onto the plate.
3. One Kontext edit: "Blend the woman into the room: match the lamp light on her face and clothes, add her shadow on the armchair. Keep her face, hair, clothes and pose exactly the same…" (`"edit": ["SHOT_comp", "…"]`).
4. Close-ups are crops of the approved result (`"crop": [...]`), never new generations.
5. `faceid.py key/SHOT.png` must PASS and the eye check must pass before the frame is used.

## 6. Gate and freeze

**Gate:** the user has seen and approved every sheet and plate (show them side by side with the scores). Then:

```sh
python3 bible.py --freeze   # hashes every sheet, view and plate into bible.json "frozen"
python3 bible.py --check    # from now on fails if any approved asset changes
```

To recast later, change the file, re-run the self-consistency gate, get approval again, and `--freeze` again; record the change in `bible.decisions`.
