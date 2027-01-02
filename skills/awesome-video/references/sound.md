# Sound

Contents: order of work, effects, music, voice, mix, what to be careful about.

Sound is half of why a film feels finished. `sound.mjs` makes music, effects and the mix on the user's machine, but publication depends on the rights to each track, voice, model and input.

## Order of work

1. Mark landings with `s.sfx()` while you animate.
2. `render.mjs DIR --timeline` writes the times. Run it again after any change of timing.
3. Write `sound.json`, then run `sound.mjs DIR`. Add `--stems` to get music, effects and voice as separate files.

## Effects

| Kind | Use for | Options |
|---|---|---|
| `thud` | Something heavy lands | `gain` |
| `whoosh` | Fast travel, a wipe. Its middle is at the mark | `dur`, `pan` |
| `tick` | Small steps, counters, items in a list | `note` |
| `pop` | A shape appears or changes | `note` |
| `key` | Typing, code | |
| `riser` | Tension that ends at the mark | `dur` |
| `chime` | Success, the name at the end | `note` |
| `buzz` | An error, a refusal | |

- Mark one sound for each event that matters, and leave the rest silent. If everything clicks, nothing does.
- Give repeated ticks and pops notes from the key, rising: in C minor `[60, 63, 67, 70, 72]`. They become part of the music.
- Use the same sound for the same kind of event all through the film.
- Silence is an effect. Stop the music for half a beat before the biggest moment.

## Music

```json
{ "bpm": 120, "key": "C", "mode": "minor", "chords": ["i", "VI", "III", "VII"], "offset": 0.5,
  "sections": [
    { "at": 0,    "layers": ["bass"] },
    { "at": 2.5,  "layers": ["bass", "kick", "hat"] },
    { "at": 10.5, "layers": ["pad", "arp"] },
    { "at": 17,   "layers": ["pad", "bass", "kick", "clap", "hat", "arp"] } ] }
```

- Layers: `pad bass kick clap hat arp`. Change them where scenes change. Taking layers away is stronger than adding them. A pad starts on a bar line and rings for the bar, so to stop the music on a beat, end its section one bar earlier. A section with `"layers": []` is silence.
- Tempo: 80 to 95 calm, 100 to 115 explaining, 120 to 130 launch energy.
- At 120 bpm a beat is 0.5 s and a bar is 2 s, so scenes of 2, 4 and 6 s fall on bars. Set `offset` so that beat one meets the first hit.
- `"file": "music/track.mp3"` uses a track that the user has the right to publish, ducked and levelled in the same way.
- `musicGain`, `sfxGain` and `duck` (all dB) adjust the balance. Under a voice, plain is better: try `pad` alone first.

The synthesised bed is simple on purpose. It suits graphic work. For a film that depends on its score, tell the user that a licensed track would lift it.

## Voice

- `voice.py` uses Kokoro-82M: check the exact model and voice file licenses before use. Local synthesis requires verified downloads first. American voices start with `af_` or `am_`, and British with `bf_` or `bm_`. `af_heart`, `af_bella`, `am_michael` and `bf_emma` are good first choices. Spanish, French, Hindi, Italian, Japanese, Portuguese and Chinese voices exist, with less even quality; ask a native speaker to listen.
- Aim for 140 to 165 words a minute. Short lines read faster than long ones, so give a rushed line its own `"speed"`, around 0.8. `voice.py` prints the pace and warns.
- A user's own recording is better than any model. Put WAV files in `build/voice/`, and write `build/voice.json` in the same form.
- Do not publish audio from the macOS `say` command. Verify the applicable rights before distributing any synthesized speech.

## Mix

`sound.mjs` puts the voice well above the music, ducks the music just before each line, and brings the whole to -14 LUFS with a true peak under -1 dBTP. Use `--lufs -16` for podcasts and `--lufs -23` for European broadcast.

Check the encoded file separately for level, clipping, intelligibility and silence. To view the waveform, use `ffmpeg -i build/mix.wav -lavfi showwavespic=s=1600x300 build/wave.png`. Then ask the user to listen on a phone and on headphones.
