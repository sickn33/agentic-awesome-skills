# Engine: the stage.js API

Contents: page, video, scenes, tweens, helpers, whole-film tools, voice, checker marks, commands, pitfalls.

## Page

```html
<div id="stage">
  <section id="hook"><h1>Words</h1></section>
  <section id="proof"><div class="cam">...</div></section>
</div>
<script src="stage.js"></script>
<script src="build/voice.js"></script>   <!-- only with narration -->
<script>
const v = Stage.video({ width: 1920, height: 1080, fps: 30, background: '#0e1036' });
v.scene('hook', { dur: 2.4, intent: 'Stop the scroll' }, s => { s.rise('h1', 0); });
v.scene('proof', { dur: 5, overlap: .5, in: { type: 'push', dir: 'left' }, intent: 'Show the result' }, s => { s.tween('.cam', { scale: [1, 1.08] }, { at: 0, dur: 4 }); });
v.ready();
</script>
```

Open the page through a reviewed loopback-only server rooted in the clean project to preview it: space plays, arrow keys step one frame, and `?t=4.2` jumps.

## Scenes

`v.scene(id, options, build)`; scenes follow each other unless you set `start`.

| Option | Meaning |
|---|---|
| `dur` | Seconds. Required |
| `start` | Absolute start, for timing to a voice. It wins over `overlap` |
| `overlap` | Seconds shared with the scene before, needed for a transition |
| `in` | `'fade'` or `{type, dir, dur, ease}`. Types: `push cover wipe iris zoom fade`. `iris` takes `x`, `y` in percent |
| `z` | Stacking order; later scenes are on top by default |
| `intent` | One line on why this scene exists |

The scene before stays on screen until the transition has covered it. With `start`, give the length in `in`: `{type: 'wipe', dur: .45}`.

## Inside a scene

Every `at` is in seconds from the start of the scene. Calls chain.

| Call | Does |
|---|---|
| `s.tween(target, {prop: [from, to]}, {at, dur, ease, stagger, from})` | The main tool. `from: 'end'` or `'center'` changes the stagger order |
| `s.to(target, {prop: value}, t)` | Continues from the previous value |
| `s.from(target, {prop: value}, t)` | From this value to the resting one |
| `s.set(target, {prop: value}, at)` | Changes at once |
| `s.count(target, a, b, {at, dur, format})` | Number that runs |
| `s.type(target, {at, cps})` | Typewriter, with a still layout |
| `s.rise(target, at, {by, y, blur, dur, stagger, out})` | Words arrive out of focus from below, and leave at `out` |
| `s.cursor(target, [[t, x, y], ...], [clicks], [tipX, tipY])` | A pointer that travels and clicks |
| `s.camera([{at, x, y, scale, rotate, ease, from}], target?)` | Moves `.cam` or `[data-depth]` layers |
| `s.morph(path, [d1, d2], {at, dur, turn})` | Shape to shape |
| `s.along(target, path, {at, dur, turn})` | Moves down an SVG path |
| `s.footage(img, name, {at, in, speed})` | Plays a prepared clip |
| `s.frame((t, p) => ...)` | Anything else. Runs on every frame |
| `s.sfx(kind, at, {gain, note, dur, pan})` | Leaves a mark for the sound |
| `s.$`, `s.$$` | Query inside the scene |

**Target:** a selector inside the scene, an element, or a list. **Values:** numbers, or strings of the same shape, such as `'62%'`, `'#ff6548'` or `'inset(0% 0% 0% 0%)'`. A value may be a function `(i, n, el) => ...`.

**Properties:** `x y z scale scaleX scaleY rotate rotateX rotateY skewX skewY opacity blur draw`, plus any CSS property in camelCase or `--variable`.

**Eases:** `linear hold inQuad outQuad inOutQuad inCubic outCubic inOutCubic inQuart outQuart inOutQuart inExpo outExpo inOutExpo inOutSine outBack spring(bounce) steps(n)`, or a function from 0..1 to 0..1.

**Text:** `Stage.split(el, 'words' | 'chars')` returns spans to stagger. Do not split joined scripts such as Arabic or Devanagari by character.

**Maths:** `Stage.map(t, 0, 1, 62, 125, 'outExpo')`, `Stage.lerp`, `Stage.clamp`, `Stage.mix(colourA, colourB, p)`, `Stage.random('seed')`.

## Whole-film tools

- `v.captions(VOICE)` adds captions. Words get the class `on` once spoken and `now` while spoken; set `--caption-on` and `--caption-now`. Skip lines that are already on screen: `v.captions(VOICE.filter(l => l.id !== 'hook'))`.
- `v.grain(.14)` adds film grain, which makes files several times larger. `v.grade({lift, gamma, gain, saturation}, selector?)` grades all or part.
- `v.frame(t => ...)` runs on every frame of the film, in film time. Use it for an object that lives through several scenes; put its element in `#stage`, outside the scenes. Scenes are stacked 1, 2, 3 and so on in the order you add them (or by their `z`), so give it a `z-index` between the scenes it should sit between. It runs for the whole film: hide the element when it is not wanted.
- `v.sfx(kind, seconds, options)` marks a sound in film time. `s.sfx` uses scene time.

## Timing to a voice

```js
// Alternative scenes before v.ready(), with #hook, #page and .shutter inside #page.
const at = id => {
  const cue = VOICE.at(id);
  if (!Number.isFinite(cue?.start)) throw new Error("Missing voice cue " + id);
  return cue.start;
};
v.scene('hook', { start: 0, dur: at('page') - .3, intent: 'Introduce the subject' }, () => {});
v.scene('page', { start: at('page') - .3, dur: at('end') - at('page') + .3, intent: 'Reveal the picture' }, s => {
  const target = VOICE.at('page').words.find(w => /photo/i.test(w.w));
  if (!Number.isFinite(target?.start)) throw new Error('Missing photo word cue');
  const word = target.start - s.start;
  s.tween('.shutter', { opacity: [1, 0] }, { at: word, dur: .3 });
});
```

## Marks for the checker

- `data-decor`: texture or a picture of text, not for reading. The checker skips it and everything inside it, so mark the smallest element.
- `data-allow="small safe overlap contrast read size colour"`: this breaks a rule on purpose. It holds for the element and everything inside it. List only the rules that you mean.

## Commands

| Command | Result |
|---|---|
| `render.mjs DIR --still 1.2,3.4` | PNG frames in `build/` |
| `render.mjs DIR --draft` | Half-size, fast |
| `render.mjs DIR --from 4 --to 8` | One section |
| `render.mjs DIR --blur 4` | Final, with motion blur |
| `render.mjs DIR --scale 2` | 4K from a 1080p page |
| `render.mjs DIR --timeline` | Scene times and cues only, for `sound.mjs` |
| `render.mjs DIR --workers 2` | Fewer browser pages, for 8 GB machines |
| `check.mjs DIR` | Faults and `build/sheet.png`; with a rendered file, also `build/strip.png` |

## Pitfalls

- **Two tweens on one property:** the one that began last wins. `s.frame` runs after tweens, so writing `style.transform` there replaces a tween's `x`, `y` and `scale`. Put the two on nested elements.
- **A CSS `transform` on a tweened element is replaced.** Position with `left` and `top`, and leave `transform` to the timeline.
- **State in `s.frame`:** compute from `t` alone. `count++` will differ when the renderer splits the film between workers.
- **Clipped letters:** `inset(0% ...)` cuts descenders. Use `-10%` at the top and bottom.
- **Blur is slow** on large areas, and so are SVG filters. Prefer a picture that is already blurred.
- **Canvas and WebGL:** draw inside `s.frame`, but keep words in HTML, because the checker cannot read a canvas. It also cannot see HTML text that sits on top of a canvas shape: look for that yourself. For WebGL, set `preserveDrawingBuffer: true`.
