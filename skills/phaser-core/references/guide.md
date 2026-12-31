# phaser-core

### 2. A scene with the full lifecycle

```js
// scenes/PlayScene.js
import Phaser from 'phaser';
import { createRun, stepRun } from '../rules/run.js'; // plain module, no Phaser import

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('play');
  }

  init(data = {}) {
    this.run = createRun({ level: data.level ?? 1 }); // runs on every (re)start
    this.registry.set('score', this.run.score); // establish the key before the HUD subscribes
  }

  preload() {
    this.load.image('player', 'assets/player.png');
    this.load.spritesheet('coin', 'assets/coin.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    this.player = this.add.sprite(400, 300, 'player');
    this.cursors = this.input.keyboard.createCursorKeys();
    if (!this.scene.isActive('hud')) this.scene.launch('hud');
  }

  update(time, delta) {
    const dir = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
    stepRun(this.run, { dir }, delta / 1000); // delta is milliseconds
    this.player.x = this.run.playerX;
    // Updating an existing key emits changedata-score even if the value is unchanged.
    if (this.registry.get('score') !== this.run.score) this.registry.set('score', this.run.score);
  }
}
```

### 3. Cross-scene data and events

```js
// HUD scene: react to registry changes instead of polling every frame.
create() {
  this.scoreText = this.add.text(10, 10, '', { fontSize: '20px', color: '#fff' });
  const onScore = (_parent, value) => this.scoreText.setText(`Score: ${value}`);
  onScore(null, this.registry.get('score') ?? 0); // sync on launch and every HUD restart
  this.registry.events.on('changedata-score', onScore);
  // The registry outlives scenes: remove the listener or it stacks on every restart.
  this.events.once('shutdown', () => this.registry.events.off('changedata-score', onScore));
}

```

The first write to a key emits `setdata`. Only subsequent writes emit
`changedata-score`. Seed the registry in Play's `init` and render the current value when
the HUD opens, even if the game loaded a nonzero score. For transient messages to a running
HUD, use `this.scene.get('hud').events.emit('show-message', 'Level cleared!')`.

### 4. Scene transitions

```js
this.scene.start('gameover', { score }); // stop this scene, start the target
this.scene.launch('hud');                // run in parallel; restarts it if already running
this.scene.run('hud');                   // wake if asleep, resume if paused, else start
this.scene.switch('menu');               // sleep this scene, start or wake the target
this.scene.pause();                      // stop updating, keep drawing (modal menus)
this.scene.sleep();                      // stop updating and drawing, keep state
this.scene.bringToTop('hud');            // draw order follows the scene list
```

### 5. HTML over the canvas

```js
// Requires dom.createContainer and parent in the game config (Pattern 1).
const panel = this.add.dom(400, 300).createFromHTML(`
  <form class="settings"><label>Volume <input name="vol" type="range"></label></form>`);
panel.addListener('input');
panel.on('input', (event) => this.sound.setVolume(event.target.value / 100));
```

### 6. Camera follow

```js
this.cameras.main.setBounds(0, 0, 1600, 1200);
this.cameras.main.startFollow(this.player, true, 0.1, 0.1); // lerp follow
```

## Verify

1. Build or type-check first: `npm run build` (or `npx tsc --noEmit` in a TypeScript project)
   must pass.
2. Test the rules modules with `node --test` when step 2 of the workflow was followed.
3. Run the actual build in a browser and check page errors, failed requests and the active
   scenes. Wait for gameplay readiness, then **prove input affects play**. For an existing
   Playwright test, a test-only entry can expose `window.game = game`. Use the real scene and
   control names. This example assumes a loaded, unobstructed player with room to move.

```js
// After navigation, inside a test with a Playwright page.
await page.waitForFunction(() => {
  const scenes = window.game?.scene;
  return scenes?.isActive('play') && scenes.isActive('hud') &&
    scenes.getScene('play').player?.active;
}, null, { timeout: 15000 });
const x = await page.evaluate(() => window.game.scene.getScene('play').player.x);
await page.keyboard.down('ArrowRight');
try {
  await page.waitForFunction(start => window.game.scene.getScene('play').player.x > start, x);
} finally {
  await page.keyboard.up('ArrowRight');
}
```

4. Inspect a screenshot. Check a nonzero initial score, earn a point, restart twice and
   confirm the HUD resets and updates once per change. Use `web-game-playtest` for repeatable
   browser runs when installed. Keep test globals out of the public build.

## Gotchas

- **Assets are `undefined` in `create`** → they were not queued in `preload`, or the key is
  wrong. The loader runs between `preload` and `create`. A failed file shows as a 404 in the
  console, and sprites using that key draw Phaser's placeholder "missing" texture.
- **State leaks across a restart** → fields set in the constructor. A scene instance is reused,
  so reset run state in `init()` and clear collections on `shutdown`.
- **HUD hidden, reset, or drawn underneath** → `start` stopped the gameplay scene; use
  `launch`. A second `launch` or `run` on a running scene restarts it, so guard with
  `isActive`. Scenes draw in scene-list order; call `bringToTop('hud')` if it was listed first.
- **Scene state read right after `start`/`launch` is stale** → scene operations are queued and
  run at the start of the next game step.
- **`No DOM Container set in game config`** from `this.add.dom()` → add
  `dom: { createContainer: true }` and a `parent` element to the game config.
- **Keys stay down after release, or Left + Right cancel out** → Phaser 3.90 to 4.3.0 skip
  keyboard events that are already `defaultPrevented`, so a host-page listener that cancels
  `keyup` leaves the key held. Check host listeners and extensions before touching movement
  code (diagnosis in the reference).
- **A Phaser 3 snippet runs but looks wrong in Phaser 4** → `preFX`/`postFX` and `BitmapMask`
  became filters (`obj.enableFilters()`, then `obj.filters.internal` / `.external`);
  `setMask()` with a `GeometryMask` works only under Canvas and under WebGL just warns (use
  `obj.filters.internal.addMask(shape)`); `setPipeline('Light2D')` became `setLighting(true)`;
  `setTintFill(c)` only logs an error, use `setTint(c).setTintMode(Phaser.TintModes.FILL)`;
  `Phaser.Math.TAU` is now 2π (use `Phaser.Math.PI_OVER_2` where v3 code meant π/2) and
  `Phaser.Math.PI2` is gone (use `TAU`); `Geom.Point` is gone (use `Phaser.Math.Vector2`).
- **A `RenderTexture` or `DynamicTexture` stays blank after `draw()` or `fill()`** → Phaser 4
  buffers drawing commands; call `rt.render()` after them (`preserve(true)` keeps the
  commands for the next `render()`).
- **Phaser 3 custom pipelines, renderer plugins, `Mesh` or `Plane` fail in Phaser 4** → the
  renderer was rebuilt; the old pipeline extension points and the `Mesh`/`Plane` objects are
  gone (4.2 adds `Mesh2D` for flat textured triangles). Port against the v4 migration guide
  instead of copying renderer internals. Canvas rendering still works but is deprecated.
- **Pixel art is blurry or shimmers** → set `pixelArt: true`; it turns off antialiasing and
  turns on `roundPixels`, which defaults to `false` in Phaser 4.
- **Black screen with no error** → no scene started, or the canvas has no size. Run
  `game.scene.dump()` in the console to list scene states.
- **`Cannot access 'BootScene' before initialization` in a one-file game** (Firefox: `can't
  access lexical declaration 'BootScene' before initialization`; Safari: `Cannot access
  uninitialized variable.`) → the config's
  `scene: [...]` lists classes declared further down, and `class` declarations are not
  hoisted. Put the scene classes above the config, or build the config after them.
- **Two canvases after hot reload or a React/Vue remount** → a second `new Phaser.Game` ran
  while the first was alive. Keep one instance and call `game.destroy(true)` on unmount; the
  teardown finishes on the next frame. Leave `noReturn` false or no new game can start.

## References

- Read [`references/scene-flow.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/web-engines/phaser-core/references/scene-flow.md) when a transition behaves
  unexpectedly (pause vs sleep vs stop), listeners stack up after restarts, a scene key must be
  replaced, or keys stay stuck down.

## Related skills

- `phaser-arcade-physics`: velocity, gravity, colliders, overlaps and groups.
- `game-ui-ux`: HUD and menu layout, scaling and focus rules.
- `input-systems`: rebindable, multi-device input architecture.
- `platformer`, `puzzle`, `tower-defense`: genre skills that build on Phaser.

## Version notes

Last verified: 2026-12-14 against Phaser 4.3.0.

- On 4.3 camera follow interprets lerp as the fraction per 60 Hz frame and compensates for
  elapsed time. Remove custom frame-rate compensation when migrating and compare at 30/120 Hz.
- The loader snapshots the base URL **when queuing** each file. Set it before adding files.
  Retries now back off. Wait for the scene's ready state instead of sleeping through preload.
- A timeline waits for its tweens to finish. If a transition never fires, check for an
  infinite tween. Use `chain.removeTween(tween)` to drop one tween, `chain.remove()` for
  the chain itself.
- Sources: `npm view phaser dist-tags`,
  [Phaser 4 migration guide](https://github.com/phaserjs/phaser/blob/v4.0.0/changelog/v4/4.0/MIGRATION-GUIDE.md),
  [Phaser 3 to 4 article](https://phaser.io/news/2026/04/migrating-from-phaser-3-to-phaser-4-what-you-need-to-know),
  [4.3 migration notes](https://github.com/phaserjs/phaser/blob/v4.3.0/changelog/v4/4.3/CHANGELOG-v4.3.0.md),
  [DataManager](https://github.com/phaserjs/phaser/blob/v4.3.0/src/data/DataManager.js).
