# Project file schema

Every field the scripts accept, who reads it, and what it means. `bible.py --check` rejects any key not listed here. Minimal working files are in `templates/` (every field appears at least once); a full real project is in `examples/flat4b/`. JSON has no comments, so this file is the commentary.

"Human" in the *Read by* column means no script reads it: it is there for the writer, reviewers and the screening, and `--check` only validates that the key is known.

## bible.json (top level)

| Field | Type | Read by | Meaning | Default |
|---|---|---|---|---|
| `title` | string | new_project, human | Film or episode title | folder name |
| `logline` | string | human, reviewers | One sentence: who wants what, what stands in the way, what turns | required for review |
| `intent` | string | human, screening reviewer | Two lines: the effect on the viewer (Stage 1, USC "intent") | — |
| `synopsis` | string | human, screening reviewer | Two lines: what we see | — |
| `theme` | string | human | One line | — |
| `dramatic_question` | string | human | The open question held from second 3 | — |
| `tone` | string | human | Tone in one line | — |
| `tone_exception` | string | human | The one allowed break in tone and where it happens | — |
| `series_engine` | string | human | What repeats every episode (series only) | — |
| `aspect` | `"9:16"`, `"16:9"`, `"1:1"`, `"4:5"` | all scripts via `bible.W, H` | Frame shape; maps to 704×1280, 1280×704, 1024×1024, 896×1120 | `"9:16"` |
| `size` | `[W, H]` | all scripts | Explicit size; overrides `aspect`. Use multiples of 32 (LTX) | from `aspect` |
| `runtime` | `[min, max]` seconds | cut.py, bible.py | Target runtime; cut.py warns outside it; sets the default word budget | no check |
| `word_budget` | int | bible.py | Max dialogue words (house rule ≤60 per 45 s) | 60 × mean(runtime) / 45 |
| `subs` | `{"x": 0.455, "bottom": 0.625}` | cut.py | Subtitle centre x and last-line bottom, as fractions of W and H (safe zones: `formats.md`) | 9:16 values shown |
| `characters` | object of id → character | all | See below. The id (`"maya"`) is used in `who`, `faces`, `continuity` and `lines.json` | required |
| `location` | object | bible.py, cut.py | The main location (see below) | required |
| `locations` | object of id → location | bible.py | Extra locations, chosen per shot with `loc` | `{}` |
| `props` | object of id → description | bible.py | Props whose state the continuity timeline tracks | `{}` |
| `continuity` | list of ranges | bible.py | `{"from": ID, "to": ID, <character or prop id>: state}`; ranges must not overlap | `[]` |
| `continuity_none` | list of shot ids | bible.py | Shots with no tracked state (exteriors, inserts); every other non-aux shot must fall in a range | `[]` |
| `decisions` | list of strings | human, reviewers | The decisions log, including any deliberate direct address | `[]` |
| `frozen` | object path → hash | bible.py | Written by `bible.py --freeze` after casting approval; `--check` fails if an approved sheet or plate changes | absent |

## bible.json: a character

| Field | Type | Read by | Meaning |
|---|---|---|---|
| `name` | string | bible.py, voices.py | Name used in prompts; `lines.json` may use it as the speaker |
| `sheet` | path | faceid.py, bible.py `--freeze` | Front view, neutral, flat light (`casting-and-plates.md`) |
| `views` | object name → path | faceid.py, `--freeze` | ¾ L, ¾ R, profile, per outfit; all averaged into the identity reference |
| `voice` | string | voices.py | Kokoro voice id (e.g. `af_bella`, `am_michael`) |
| `fixed` | string | bible.py (every prompt) | Features that never change: age, hair, eyes, marks, glasses |
| `wardrobe` | string | bible.py | Default outfit; continuity states add to it |
| `faces` | `"LEFT"` or `"RIGHT"` | bible.py | Screen direction the character always faces (180° rule) |
| `place` | string | human | Where they sit or stand in the set |
| `arc` | string | human | Arc across the film |
| `want` | string | human | The objective (Stanislavski/Hagen) |
| `effort` | one of punch, press, slash, wring, dab, flick, glide, float | bible.py | Laban home effort; compiled into a behaviour clause ("moves in a light, quick and precise way") |
| `smile_ceiling` | string | bible.py | Compiled as "X's smile never goes beyond …" (e.g. "a closed-lip smile, no teeth") |
| `camera` | string | human | The character's camera relationship (Brunson: "Janine is always up close") |

## bible.json: a location

| Field | Type | Read by | Meaning |
|---|---|---|---|
| `name` | string | bible.py | "Setting: …" in every interior prompt |
| `sheet` | path | `--freeze` | Establishing set sheet |
| `layout` | string | human, reviewers | Furniture, which wall each reverse shows |
| `line_of_action` | string | human, reviewers | The axis and who faces which edge |
| `light` | string | bible.py | Light description appended to interior prompts |
| `sound` | string | bible.py | Ambient description appended to every prompt (feeds LTX's own audio) |
| `walls` | object id → description | bible.py | One entry per reverse; a shot's `wall` appends "Behind them: …" |
| `plates` | object id → path | `--freeze`, human | Empty plate per wall (`casting-and-plates.md`); use as a keyframe source by path |
| `bed` | `{"type": "rain"\|"room"\|"none", "in": 0.06, "out": 0.14}` | cut.py | Room-tone bed and its levels inside / from the first `exterior` shot on. Main `location` only. Default rain, 0.06, 0.14 |

## shots.json (`{"shots": [...]}`, in film order)

Order matters: a shot may only use an earlier shot as its source. `aux` shots are keyframe bases that never appear in the cut.

| Field | Type | Read by | Meaning | Default |
|---|---|---|---|---|
| `id` | string | all | Unique id; also the file name in `key/` and `clips/` | required |
| `aux` | bool | all | Keyframe base only: built by kontext.py, never rendered or cut | false |
| `from` | id or path | kontext.py | Copy an approved frame (centre-fitted to W×H). A path (`plates/door.png`) or the shot's own id (an approved external frame already in `key/`) also works | — |
| `crop` | `[src, x, y, w, h]` | kontext.py | Crop that box from `src` and centre-fit it to W×H | — |
| `edit` | `[src, "prompt"]` | kontext.py | One FLUX Kontext edit of `src` (one change per pass) | — |
| `mirror` | bool | kontext.py | Flip left-right after the op; eye-check the room geography | false |
| `guidance` | number | kontext.py | Kontext guidance (raise to ~4 when an edit is ignored) | 2.5 |
| `seed` | int | kontext.py | Kontext seed | 7 |
| `who` | list of character ids | bible.py, faceid.py | Characters in the shot (their text goes in the prompt) | `[]` |
| `faces` | list of character ids | faceid.py | Faces that must be visible and pass; use when `who` includes a back or shoulder (OTS) or hands only (`[]`) | `who` |
| `voice` | int | render.py, cut.py, bible.py | Voice cue number in `lines.json`; on-screen lines lip-sync, off-screen ones play in the mix | — |
| `cam` | string | bible.py | Size, lens *and* camera distance, angle | required to render |
| `img` | string | bible.py | What the frame shows | required to render |
| `move` | string | bible.py | The performance: action, eyes, hold; ends "Locked-off camera." | required to render |
| `wall` | wall id | bible.py | Which wall is behind (from `location.walls`) | — |
| `loc` | location id | bible.py | Use `locations[loc]` instead of the main location | main |
| `exterior` | bool | bible.py, cut.py | Drop the interior setting/continuity text; the bed switches to its `out` level from here | false |
| `dur` | seconds | render.py, cut.py | Clip length for shots without on-screen dialogue | 2.0 in cut |
| `use` | seconds | cut.py | Screen time taken from a silent take (before retime), or from a `clip` source | `dur` |
| `speed` | number | cut.py | Retime in post (0.5 = half speed with motion interpolation) | 1.0 |
| `push` | number | cut.py | Post push-in to this scale (>1) or pull-back from 1/push (<1) over the shot | — |
| `post_scale` | number | cut.py | Static punch-in | — |
| `grade` | `cool`, `warm`, `night` | cut.py | Per-shot grade along the colour arc | none |
| `music` | `in` or `cut` | cut.py | Music cue enters at this shot / hard-outs at this shot (one cue per film) | — |
| `title` | string (`\n` for lines) | cut.py | Burned-in title card over this shot | — |
| `hold` | seconds | render.py, cut.py | Silence added after the line so the face holds the reaction | 0 |
| `pin` | 0–1 | render.py | Strength of pinning the last frame to the keyframe on dialogue shots | 0.6 |
| `smile` | bool | render.py | Drop the smile negatives (only where the smile is the beat) | false |
| `clip` | shot id | cut.py, render.py | Cut this shot from another shot's take (no render of its own) | — |
| `in` | seconds | cut.py | For a `clip` shot: start time in the source take | just after the source's last word, else 0 |

## lines.json (dialogue; read by voices.py and bible.py)

`[{"cue": 1, "speaker": "maya", "text": "...", "speed": 1.05, "on": true, "lead": 0.8}, ...]`

| Field | Meaning | Default |
|---|---|---|
| `cue` | Voice cue number; all lines of a cue become one clip's audio, 0.15 s apart | required |
| `speaker` | Character id or name | required |
| `text` | The line as spoken (short, stressed word last) | required |
| `speed` | Kokoro speed (0.9–0.95 deadpan, ~1.05 natural comedy) | 1.0 |
| `on` | true = the speaker's face is in this shot (lip-sync); false = off-screen, mix only | true |
| `lead` | Extra silence before the cue's first line (business such as a sip) | 0 |

## voice/V{nn}.json (written by voices.py; read by cut.py and render.py)

`{"dur": 3.07, "lines": [{"who": "maya", "text": "...", "on": true, "start": 0.3, "end": 2.92}]}`, plus `V{nn}.wav` (on-screen lines only) and `V{nn}_mix.wav` (everything heard).

## Environment variables

| Variable | Script | Meaning |
|---|---|---|
| `KONTEXT_MODEL` | kontext.py | Kontext snapshot folder (default: HF cache) |
| `LTX_BIN`, `LTX_MODEL` | render.py | LTX CLI name; LTX-2.5 MLX snapshot folder |
| `HF_HOME`, `HF_HUB_CACHE`, `HF_HUB_OFFLINE` | kontext.py, render.py | Standard Hugging Face settings; offline is opt-in |
| `CLIPS`, `MUSIC`, `OUT` | cut.py | Clip folder (stand-ins for tests), music cue, output path |
| `FONT`, `FONT_INDEX` | cut.py | Subtitle font file and face index in a .ttc |
