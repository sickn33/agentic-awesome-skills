# Media translation: Audio, Video, Img, IFrame, staticFile

## Asset paths

Remotion's `staticFile("x.png")` resolves to the project's `public/` directory.
HF uses relative paths from the composition's `index.html`, conventionally
`assets/`:

```tsx
<Img src={staticFile("logo.png")} />
```

```html
<img src="assets/logo.png" />
```

When translating, copy the asset from `remotion-src/public/x` to
`hf-src/assets/x`. Multiple files can be batched with a setup script;
see T2's `setup.sh` for an example pattern.

## `<Audio>`

```tsx
<Audio src={staticFile("music.wav")} volume={0.5} />
```

```html
<audio
  data-start="0"
  data-duration="6"
  data-track-index="2"
  data-volume="0.5"
  src="assets/music.wav"
></audio>
```

`data-start` and `data-duration` are required — the runtime needs them to
schedule the audio. Default to the composition's full duration if Remotion
didn't specify trim.

### Volume ramps

```tsx
<Audio src={staticFile("music.wav")} volume={(f) => interpolate(f, [0, 30], [0, 1], {extrapolateRight: "clamp"})} />
```

Volume ramps become a `data-automation` volume lane on the `<audio>`
(form in `/media-use` → `references/mixing.md`); `data-volume`
is the static baseline.

### Trim / playbackRate

```tsx
<Audio src={staticFile("music.wav")} trimBefore={60} durationInFrames={120} playbackRate={1.5} />
```

```html
<audio
  data-start="0"
  data-duration="2.6666666666666665"
  data-track-index="2"
  data-media-start="2"
  data-playback-rate="1.5"
  src="assets/music.wav"
></audio>
```

At 30 fps the media begins at source second 2. Playing 120 source frames at 1.5× occupies 80 composition frames (8/3 seconds). With legacy `startFrom` and `endAt`, subtract the start from the exclusive end to obtain the source frame count.

## `<Video>` and `<OffthreadVideo>`

```tsx
const video = <Video src={staticFile("intro.mp4")} playsInline />;
const alternative = <OffthreadVideo src={staticFile("intro.mp4")} />;
```

```html
<!-- intro.mp4 has an audio stream -->
<video
  playsinline
  data-has-audio="true"
  data-start="0"
  data-duration="5"
  data-track-index="0"
  src="assets/intro.mp4"
></video>

<!-- intro.mp4 is silent (or the Remotion element is muted) -->
<video
  playsinline
  muted
  data-start="0"
  data-duration="5"
  data-track-index="0"
  src="assets/intro.mp4"
></video>
```

`<OffthreadVideo>` is a Remotion-specific optimization for headless
rendering. HF runs in headless Chrome already, so the off-thread variant
collapses to a regular `<video>`.

`playsinline` is required for the runtime to autoplay (browser policy); always
emit it. Check the source file for an audio stream first:
`ffprobe -v error -select_streams a -show_entries stream=codec_type -of csv=p=0 <file>`
(non-empty output means it has audio). Remotion `<Video>` maps to
`<video playsinline>` + `data-has-audio="true"` only when the file has an audio
stream and the Remotion source does not set `muted` or `volume={0}`; otherwise
emit `muted`. Silent b-roll with `data-has-audio="true"` aborts the render
(`ASSET_MEDIA_TYPE_MISMATCH`).

## `<Img>`

```tsx
<Img src={staticFile("logo.png")} style={{ width: 200, height: 200 }} />
```

```html
<img src="assets/logo.png" style="width: 200px; height: 200px;" />
```

Preserve the CSS dimensions, including fractional pixels. If the original style has
animated dimensions, the GSAP tween animates them — see [timing.md](timing.md).

## `<IFrame>`

```tsx
<IFrame src={staticFile("reviewed.html")} />
```

```html
<iframe sandbox src="assets/reviewed.html" title="Local preview"></iframe>
```

Inspect a local, self-contained document before embedding it. Block remote loads and omit credentials. Check the target renderer’s capture mode and frame stability. Use approved prerendered media if deterministic capture fails. See
[hyperframes-vs-remotion.mdx](https://github.com/heygen-com/hyperframes/blob/main/docs/guides/hyperframes-vs-remotion.mdx)
for details.

## `delayRender()` / `continueRender()`

```tsx
const [handle] = useState(() => delayRender());
useEffect(() => {
  let active = true;
  loadAsset().then(() => { if (active) continueRender(handle); })
    .catch((error) => { if (active) cancelRender(error); });
  return () => { active = false; };
}, [handle]);
```

This example also uses React state and effects, which require manual review. Remove the pair only when the target renderer waits for the same asset. For custom asynchronous operations provide an equivalent readiness signal with error handling or materialize approved inputs before rendering.

## When the asset isn't a file

If Remotion's media source is a Buffer, dataURL, or URL.createObjectURL,
the asset doesn't exist on disk and can't be copied via setup.sh. Two
options:

1. Materialize the asset at translation time — write the buffer to a file
   in `hf-src/assets/`.
2. Embed as a data URL directly in the HTML (`src="data:image/png;base64,..."`)
   for small assets (< 100 KB).

For audio/video Buffers, option 1 is preferred — base64-encoded media
bloats the HTML and slows the renderer.

<!-- AAS adapted the translation guidance and examples in January 2027. -->
