# Motion: making it move like something

Contents: purpose, easing, timing, camera and depth, transitions, vector tricks, 3D, blur, recipes.

## Start with a verb

Say what the object does before you choose numbers: it drops, slams, unrolls, is stamped, is pulled by its neighbour. "Animates in" is not a verb. Weight tells the viewer what a thing is, so a headline and a tooltip should not move alike.

## Easing by role

| Role | Ease | Why |
|---|---|---|
| Arrives | `outExpo`, `outQuart` | Fast entry, long settle: the eye catches it early |
| Leaves | `inQuart`, `inCubic` | Accelerates away; nobody watches it go |
| Travels on screen, camera | `inOutCubic`, `inOutQuart` | Starts and ends at rest |
| Slow drift under a scene | `linear`, `inOutSine` | Should not be noticed |
| Has mass, lands | `spring(.2)` to `spring(.4)` | One small overshoot |
| Impact | `inCubic` into the hit, then a spring | Speed peaks at contact |

The most common mistake is one ease and one duration for everything. Use two or three on purpose. `linear` is right for opacity flashes, clocks and slow zooms, and wrong for objects.

## Timing

- Distance sets duration: 0.25 s for a nudge, 0.6 s across a third of the screen, 0.9 s for the whole of it.
- Exits take about 60% of the entrance time.
- Overlap. Start the next thing when the last one is 60 to 70% finished. Waiting for each to finish feels like a slide show.
- Stagger letters 0.02 to 0.04 s, words 0.06 to 0.12 s, large blocks 0.1 to 0.2 s. Keep the whole group under 0.8 s.
- Put landings on beats and words, not starts. If a move of 0.5 s must land at 4.0, start it at 3.5. With `outExpo` it looks landed after about 40% of its time, so start at 3.8.
- Sound and picture on the same frame feel right. Sound early feels wrong.
- After a big hit, hold. Let half a second pass with nothing new.

## Camera and depth

`s.camera([...])` moves a `.cam` wrapper, or every `[data-depth]` layer at its own rate.

- Push in to focus, pull out to reveal, and travel sideways to connect. A move with no reason is a screensaver.
- A drift of 3 to 5% across a held scene keeps it alive.
- Depth: 0 for sky, 0.1 to 0.3 far, 1 for the subject, 1.5 to 2 for blurred foreground. Put the title between two layers, so that a hill covers its foot. That one overlap sells the space.
- Oversize layers by 20% or more, or their edges will show.

## Transitions

Built in: `push`, `cover`, `wipe`, `iris`, `zoom`, `fade`, or no `in` for a hard cut.

- Hard cuts are the normal case when the energy is high. Cut on a movement or a beat.
- Join scenes with something they share: a dot grows until it is the next background; a line in one scene becomes the axis in the next. Write these by hand with `s.frame`. They are worth the effort.
- Keep direction. If the film moves left to right, `push` left each time, and reverse only for "back" or "undo".
- Two or three kinds in one film. `fade` means time passing, so use it at most once.

## Vector tricks

- **Morph:** `s.morph('#shape', [d1, d2], {...})`. Outlines are resampled, so any two closed shapes work. If it twists, change `turn` a little at a time.
- **Draw:** `s.tween('#line', {draw: [0, 1]}, ...)` draws a stroke. Put a dot at its tip with `s.along`.
- **Mask:** animate `clipPath` between two `inset()`, `circle()` or `polygon()` values with the same number of points. Reveal type from behind an edge instead of fading it.
- **Squash and stretch:** volume stays the same, so scale 1.3 in one axis means about 0.77 in the other. Use it for a frame or five, not for corporate logos.
- **Repeat with offset:** copy an element 8 to 40 times, and drive each copy by index and time. Radial bars, tiles and rain are all this.
- **Show the tool:** control points, guides and frame numbers are honest decoration when the film is about making.

## 3D

Set `perspective: 1400px` on the scene and `transform-style: preserve-3d` on what turns. Tween `rotateX`, `rotateY` and `z`. A slow tilt of 8 to 16 degrees on a screenshot gives light and depth; 45 degrees makes it unreadable. For real 3D models, draw to a canvas with a library kept in the project, and render it inside `s.frame`.

## Motion blur

`render.mjs --blur 4` averages four moments inside each frame, as a camera shutter does. Fast moves become smooth instead of stepping. It multiplies render time, so leave it off for drafts.

Blur averages several moments, so a number that you change yourself in `s.frame` turns into a smear. Change it on whole frames only: `Math.floor(t * fps) / fps`. `s.count` already does this.

If an object travels further between two samples than its own outline is wide, you see separate ghosts. Test the fastest second before the full render, `--from 3 --to 4 --blur 4`, and use 8 or slow the move if it breaks up.

## Recipes

```js
// A slab drops, crushes what is there, and the word on it rebounds
s.tween('.slab', { y: [-1200, 0] }, { at: 2 - .16, dur: .16, ease: 'inCubic' })
 .tween('.old',  { scaleY: [1, .2], y: [0, 420] }, { at: 1.9, dur: .1, ease: 'linear' })
 .tween('.word', { scale: [1.12, 1] }, { at: 2, dur: .6, ease: 'spring(.35)' })
 .sfx('thud', 2, { gain: 1.6 });

// Type opens like a lens, and is uncovered instead of faded
s.tween('h1', { fontStretch: ['62%', '118%'], clipPath: ['inset(-10% 100% -10% 0%)', 'inset(-10% -5% -10% 0%)'] }, { at: .1, dur: .7, ease: 'outExpo' });

// A falling ball: gravity, not an ease
s.frame(t => { const p = Math.min(1, t / .5); ball.style.transform = `translateY(${-400 * (1 - p * p)}px)`; });

// Pulse on every beat at 120 bpm
s.frame(t => { const k = Math.exp(-(t % .5) * 10); core.style.transform = `scale(${1 + .3 * k})`; });
```

Study `examples/one-dot` in the repository for morphs, paths, parallax and 3D type, and `examples/self-portrait` for timing pictures to a voice.
