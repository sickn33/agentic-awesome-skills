---
name: tunesmith
description: "Compose original music and sound effects as short text files, render them locally to WAV, MP3, MIDI or MP4, and fix the mix from a measured report. No audio model or API key."
category: audio
technologies: [nodejs]
risk: critical
source: self
source_type: self
date_added: "2026-12-29"
author: 7h30th3r0n3
tags: [audio, music, sound-effects, soundtrack, midi]
---

# Tunesmith

## Overview

Write a song or a sound effect as a short text file, then render it on the user's machine with the open-source `tunesmith` engine (MIT, one JavaScript file, no dependencies). Each render returns measurements: loudness, low/mid/high balance, the level of each track, and notes outside the key. That report matters because an agent cannot hear its result.

It differs from `music-generation-studio` and `suno-lyrics-to-song`, which use music models, and from `sfxmint`, which looks up ready-made files. `soundtrack` writes a Web Audio score inside an animation project. This skill produces a standalone audio file, a MIDI file and an editable text source.

## When to Use

- The user wants background music, a jingle, a game loop, or a soundtrack with hits at exact times.
- The user wants sound effects such as a click, whoosh, coin or riser, with no download from a sound library.
- Use a model-based skill instead when the user wants vocals or realistic recorded instruments.

## Prerequisites

- Node.js 20 or later, and Git, which `npx` uses to fetch the tagged release. MP3, M4A, OGG, FLAC and MP4 output also needs `ffmpeg`. WAV and MIDI do not.
- Network access: `npx` downloads the pinned release from GitHub and runs it, and it may contact GitHub again on later runs. Tell the user this and get their approval first. The rendering itself runs locally. To work offline, download `tunesmith.mjs` from the release page once and run `node tunesmith.mjs` in place of the `npx` command.

## How It Works

### 1. Establish the inputs

Ask only for what is missing and changes the result: the use, the length, the mood, and the times of any cuts. Pick the file name and folder. If the output file already exists, ask before replacing it.

### 2. Read the language

```bash
npx -y github:7h30th3r0n3/tunesmith#v0.2.0 spec
```

This prints the whole language on about one page. Read it before writing.

### 3. Write the song

Start with chords, bass and drums, then add one melody with rests. Give the piece two sections if it is longer than about 20 seconds. For a video, set `length` to its duration and put a `cue` on each cut. In 4/4, one bar lasts 240 / bpm seconds, so pick a bpm that puts a bar on the main cut.

Write original melodies. If the user names a known song or a living artist, keep the mood, tempo and instruments, and write a new tune.

### 4. Render and correct

```bash
npx -y github:7h30th3r0n3/tunesmith#v0.2.0 song.tune -o song.wav
```

Read the `check` lines, change the text, and render again. An error gives the line number and a suggested fix. Stop when nothing important stands out, or after about three rounds.

### 5. Verify the result

Confirm that the file exists and that the reported duration is the one requested. Give the user the audio file and, for a song, the `.tune` source. Say that you did not listen to it and ask them to.

## Examples

```text
User request: Make a short, calm loop for my app's onboarding screen.
Inputs: 84 bpm, 4 bars, WAV
```

```text
title Onboarding
bpm 84
length 11.429
key D major
section a 4
  chords Dmaj9 Bm7 Gmaj7 A7sus4
  keys   hold
  bass   root x.....x...x.....
  shaker x.o.x.o.x.o.x.o.
  bell   F#5:1 A5:1 -:2 | -:4 | B5:1 A5:1 -:2 | -:4
```

Expected result: a WAV file of about 11.43 seconds, which is four bars at 84 bpm, and a report. Without `length`, the file would also hold about 2.5 seconds of reverb tail and would not loop in time.

One sound effect. This writes only the audio file. For an editable source, put `cue 0.35 whoosh` in a `.tune` file and render that:

```bash
npx -y github:7h30th3r0n3/tunesmith#v0.2.0 sfx whoosh -o whoosh.wav
```

## Limitations

- No vocals, no samples, and no realistic orchestra.
- A clean report means that no measured problem was found. It does not mean the music is good.
- The same text gives the same audio on the same Node.js version. Other versions may differ slightly.

## Safety and side effects

The first command downloads and runs third-party code from GitHub, pinned to a release tag. `npx` may contact GitHub on each run. The engine itself makes no network request. It writes the output file, and replaces an existing file of the same name without asking. It needs no account, no key and no payment.

## Sources and related skills

- Engine and documentation: https://github.com/7h30th3r0n3/tunesmith. The author of this skill also wrote the engine.
- Related skills: `sfxmint`, `soundtrack`, `music-generation-studio`, `audio-design`.
