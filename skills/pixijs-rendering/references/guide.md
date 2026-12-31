# pixijs-rendering

### 2. Layers as containers

```js
import { Container } from 'pixi.js';

const world = new Container();       // camera: move or scale this, not every sprite
const hud = new Container();         // added last, so it draws over the world
app.stage.addChild(world, hud);

world.position.set(-camera.x, -camera.y);
world.scale.set(2);
```

### 3. One game loop on the ticker

```js
app.ticker.add((ticker) => {
  const dt = ticker.deltaMS / 1000;  // seconds since the last frame
  stepGame(state, input, dt);        // rules live in a plain module
  bunny.rotation += 1.5 * dt;
});
```

### 4. Pointer input and dragging

Use one pointer per drag. A sprite's position is local to its parent. Converting from
screen coordinates first keeps the grab point under the finger inside a scaled world.

```js
bunny.eventMode = 'static';
bunny.cursor = 'grab';
let drag = null;
bunny.on('pointerdown', event => {
  if (drag || event.button !== 0) return;
  const p = event.getLocalPosition(bunny.parent);
  drag = { id: event.pointerId, dx: p.x - bunny.x, dy: p.y - bunny.y };
});
bunny.on('globalpointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const p = event.getLocalPosition(bunny.parent);
  bunny.position.set(p.x - drag.dx, p.y - drag.dy);
});
function release(event) {
  if (drag?.id === event.pointerId) drag = null;
}
function cancel() { drag = null; }
bunny.on('pointerup', release).on('pointerupoutside', release);
app.canvas.addEventListener('pointercancel', release);
window.addEventListener('blur', cancel);

// Call as part of this sprite's teardown.
function removeDrag() {
  cancel();
  app.canvas.removeEventListener('pointercancel', release);
  window.removeEventListener('blur', cancel);
  bunny.destroy(); // removes its own listeners, leaves shared textures alone
}
```

Try grabbing off-centre. Drag past the sprite's old bounds, release outside, then move
again. Try cancelling a touch and starting a fresh drag. A second finger should have no
effect on the first drag.

### 5. Load a screen's assets by name

```js
// addBundle works at any time; Assets.init({ manifest }) only works before the first load.
Assets.addBundle('level-1', [
  { alias: 'hero', src: 'assets/hero.png' },
  { alias: 'atlas', src: 'assets/characters.json' }, // TexturePacker JSON
]);
Assets.addBundle('level-2', [{ alias: 'boss', src: 'assets/boss.png' }]);

const level = await Assets.loadBundle('level-1');
const hero = new Sprite(level.hero);
Assets.backgroundLoadBundle('level-2'); // warm the next screen while this one plays
```

### 6. Render group for a large static layer

```js
const background = new Container({ isRenderGroup: true });
app.stage.addChildAt(background, 0);
// Hundreds of static tiles go in here. Moving `background` stays cheap;
// adding and removing children every frame cancels the benefit.
```

## Verify

1. `npm run build` (or `npx tsc --noEmit`) passes.
2. With the dev server running and `window.app` exposed as in Pattern 1, run
   `node smoke.mjs <url>` with the project’s reviewed, locked Playwright and Chromium versions.
   This example expects a running ticker. For on-demand rendering, wait for your own
   first draw. Without a browser driver, run the available build and logic checks and
   say which visual or input checks remain.

```js
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: process.env.PLAYTEST_CHANNEL });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => errors.push(r.failure()?.errorText));
  await page.goto(process.argv[2]);
  await page.waitForFunction(() => {
    const app = window.app;
    return app?.renderer && app.stage.children.length > 0 && app.ticker.started &&
      app.canvas.width > 0 && app.canvas.height > 0;
  }, null, { timeout: 15000 });
  const first = await page.evaluate(() => window.app.ticker.lastTime);
  await page.waitForFunction(t => window.app.ticker.lastTime > t, first, { timeout: 5000 });
  await page.screenshot({ path: 'smoke.png' });
  const state = await page.evaluate(() => ({
    backend: window.app.renderer.name,
    stageChildren: window.app.stage.children.length,
    tickerRunning: window.app.ticker.started,
    canvasSize: [window.app.canvas.width, window.app.canvas.height],
  }));
  console.log(JSON.stringify({ ...state, errors }, null, 2));
  if (errors.length) process.exitCode = 1;
} catch (error) {
  console.error(errors); // include the original page error even on a wait timeout
  throw error;
} finally {
  await browser.close();
}
```

Expect a backend name, a non-zero child count, `tickerRunning: true`, a canvas size other
than 0 × 0, and no errors. Open `smoke.png`: a correct display list with missing textures
still renders blank sprites.

## Gotchas

- **Blank canvas, or `TypeError` reading `canvas` or `screen`** → `init()` was not awaited,
  or options went to the constructor. `app.stage` exists at once, but `app.renderer` is
  `undefined` until `init()` resolves.
- **Ticker callback animates nothing (`NaN`)** → the callback's argument is the `Ticker`,
  not a delta number. Read `ticker.deltaTime` or `ticker.deltaMS` from it.
- **Speed changes with frame rate** → movement was not scaled by delta. `deltaTime` is a
  multiplier (≈1 at 60 Hz), not milliseconds.
- **Clicks do nothing** → `eventMode` is still `'passive'`. Use `'static'`, or `'dynamic'`
  for objects that move under a still cursor.
- **Drag stops at the object's edge** → `pointermove` fires only over the object in v8; use
  `globalpointermove`.
- **`AssetManager already initialized` warning, then `loadBundle` returns `undefined`** →
  `Assets.init({ manifest })` ran after an `Assets.load`, so the manifest was ignored. Call
  `init` once before any load, or register bundles with `Assets.addBundle`.
- **`Texture.from(url)` gives a blank texture** → in v8 it only reads the `Assets` cache.
  `await Assets.load(url)` first and use the returned texture.
- **`addChild` on a `Sprite`, `Graphics` or `Text` logs a deprecation warning** → only
  `Container`s should hold children in v8. Put the sprite and its children side by side in a
  `Container`.
- **Right-click opens the browser menu over the game** → listen for `contextmenu` on the
  object and call `event.preventDefault()` (PixiJS 8.22+); cancelling `rightdown` does not
  stop the menu. On older 8.x, add a native `contextmenu` listener to `app.canvas`.
- **Pixel art is blurry or shimmers** → set `TextureStyle.defaultOptions.scaleMode =
  'nearest'` before loading (or `texture.source.scaleMode = 'nearest'` per texture), and pass
  `roundPixels: true` to `init()`.
- **WebGPU-only code fails on some machines** → `preference` is a hint and PixiJS falls back.
  Branch on `app.renderer.name` before using backend-specific features.
- **Memory grows across levels** → `removeChild` frees nothing on the GPU. `destroy()` removed
  objects and `Assets.unload()` assets the next screen does not use.
- **Flicker or corrupt textures after re-creating the app in the same tab** → destroy the old
  one with `app.destroy({ removeView: true, releaseGlobalResources: true })`.
- **Porting v7 code** → `Loader`/`loader.add` became `Assets.load`;
  `new Application({...})` became an empty constructor plus `await app.init({...})`;
  `beginFill()`/`endFill()` became shape-first `.rect(...).fill(...)`; `app.view` became
  `app.canvas`; `interactive = true` became `eventMode = 'static'`; `buttonMode` became
  `cursor = 'pointer'`; `cacheAsBitmap` became `cacheAsTexture()`. The old `app.view` and
  constructor options still work with deprecation warnings; `interactive = true` is still a
  silent alias for `eventMode = 'static'`, but prefer `eventMode`.

## References

- Read [`references/assets-and-display.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/web-engines/pixijs-rendering/references/assets-and-display.md) when working
  with sprite sheets and animations, background loading and unloading, `Graphics`, `Text`
  and `BitmapText`, `TilingSprite`, `ParticleContainer`, filters, or teardown and context
  loss.

## Related skills

- `web-game-playtest`: capture input, state changes and runtime errors in a local build.
- `phaser-core`: a full 2D game framework with scenes, physics and input.
- `create-game-assets`: making and packing the sprites and atlases PixiJS loads.
- `game-ui-ux`: HUD and menu layout rules for the `hud` layer.
- `prototype-fast`: greyboxing a playable slice.

## Version notes

Last verified: 2026-12-14 against pixi.js 8.23.0 (npm `latest`, released 2026-11-11).

- 8.22 added the federated `contextmenu` event.
- 8.23 sends `globalpointermove`, `globalmousemove` and `globaltouchmove` to an interactive
  ancestor of the object under the pointer (such as an interactive `app.stage`) once per move
  instead of twice; code that counted calls or summed movement per call sees half as many.
- The renderer order `["webgl", "webgpu", "canvas"]`, the deprecation warnings for
  constructor options, `app.view` and leaf `addChild`, and the cache-only `Texture.from` were
  checked in the 8.23.0 build.
- PixiJS's Quick Start still says Vite 6.0.6 and older fail on top-level `await` in the boot
  code; on those versions wrap boot in an async function. Current Vite is 8.x.
- Sources: [v8.23.0 release notes](https://github.com/pixijs/pixijs/releases/tag/v8.23.0),
  [v8.22.0 release notes](https://github.com/pixijs/pixijs/releases/tag/v8.22.0),
  [PixiJS v8 migration guide](https://pixijs.com/8.x/guides/migrations/v8),
  [Quick Start](https://pixijs.com/8.x/guides/getting-started/quick-start),
  `npm view pixi.js dist-tags`.
