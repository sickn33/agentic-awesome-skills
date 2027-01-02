---
name: "audio-design"
description: "Engine-neutral game audio technique: bus layout, volume sliders in decibels, loudness, ducking music under dialogue, adaptive music and SFX variation, with Godot, Unity and FMOD/Wwise mappings."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/audio-design/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Audio design

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/audio-design/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/disciplines/audio-design). Match the project’s engine version. Test the smallest playable case before integrating.

Game audio is a mixing graph plus a music system. Every sound plays into a small set of buses
that the settings sliders and ducking act on, and music reacts to play through layers and
segments instead of one loop. This skill owns those decisions; `godot-audio`, Unity's
AudioMixer or FMOD/Wwise supply the API.

## When to use

- Design a bus layout, volume sliders, group effects and a loudness target.
- Duck music and ambience under voice or big impacts.
- Build adaptive music, SFX variation, or beat-quantized gameplay.

**Not this skill:** Godot node, bus and stream API questions go to `godot-audio`; settings menu
layout goes to `game-ui-ux`; triggering sounds from hits goes through `game-feel`'s feedback
bundle.

## Workflow

1. **Inventory first.** List every player or `AudioSource` and the bus or mixer group it
   outputs to; anything on Master or with no group bypasses the sliders.
2. **Lay out buses**: `Master ← MusicDuck ← Music`, `SFX`, `Ambience`, `UI`, `Voice`. Sliders map
   to bus gain; nobody sets per-clip volumes by hand.
3. **Map sliders to decibels**: square the 0..1 slider, convert with `linear_to_db`, mute at 0.
4. **Set headroom and a loudness target**: true peak at or below -1 dBTP; integrated loudness
   about -24 LUFS (±2) for console/PC on TV or speakers and about -18 LUFS (±2) for handheld and
   mobile. Streaming-music targets such as -14 LUFS are not game targets.
5. **Duck** music under voice with a sidechain compressor or by tweening a dedicated duck bus.
6. **Make music adaptive**: vertical layers for intensity, horizontal segments switched on bar
   lines for state changes, stingers for one-off events (see the reference).
7. **Vary repeated SFX** with sample pools and small pitch and volume offsets.
8. **Measure and listen where possible.** For a mix review, capture a representative
   2–5 minute session or a complete shorter run with the available tools.
   - In Godot with a renderer, try
     `xvfb-run -a godot --path . --write-movie capture.avi --fixed-fps 60 --quit-after 9000`.
     Avoid `--headless` for this capture on 4.7.2 (see Version notes).
   - `ffmpeg -hide_banner -nostats -i capture.avi -vn -af ebur128=peak=true:framelog=quiet -f null -`
     measures integrated loudness and true peak. Compare with the target in step 4.
   - Listen to the busiest moment and a quiet transition. Are important cues audible?
     Does ducking pump? Is the beat continuous? Report anything you couldn't hear or test.

For a small browser game, exercise the first sound through real input. Check for a suspended
`AudioContext`, silence after tab switching and duplicated playback after restarting. A
test-only [AnalyserNode](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData)
connected **after** the master gain can check the digital signal during a repeated cue.
Sample multiple buffers while the cue plays. Expect nonzero samples, silence after muting
and draining the previous buffer, then nonzero samples after unmuting and triggering again.
Avoid a second connection to the speakers. This checks the signal path. It cannot tell you
how a mix sounds on a phone.

## Patterns

Snippets are Godot 4.7 GDScript; the Unity 6.3 LTS and middleware equivalents follow each one.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
