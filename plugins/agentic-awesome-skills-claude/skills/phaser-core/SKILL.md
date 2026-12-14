---
name: "phaser-core"
description: "Sets up and debugs Phaser 4 games (and pinned Phaser 3.90): Game config, Scene lifecycle, the loader, scene transitions and Phaser 3 to 4 migration."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/web-engines/phaser-core/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Phaser 4 core

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/web-engines/phaser-core/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/web-engines/phaser-core). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Builds the foundation of a Phaser game: one `Phaser.Game`, a scene per screen, assets loaded
per scene into a global cache, and a clear split between game rules and the scenes that draw
them. New projects target **Phaser 4.2**. A project pinned to Phaser 3.90 stays on 3.x unless
the user asks for a migration.

## When to use

- Starting a Phaser game, structuring scenes, loading assets, wiring cameras, passing data
  between scenes, or porting Phaser 3 code to Phaser 4.
- The project has `phaser` in `package.json`, `import Phaser from 'phaser'`, or classes that
  extend `Phaser.Scene`.
- Not for bodies, colliders and movement (`phaser-arcade-physics`), Matter.js physics, or
  engine-neutral menu and HUD design (`game-ui-ux`; load it next to this skill for UI work).

## Workflow

1. **Read the installed major.** Check `package.json` and the lockfile. Phaser 3 and 4 share
   the scene model but not the renderer, so a v3 snippet can run and still look wrong in v4.
2. **Keep rules out of scenes.** Put state and rules (score, turns, inventory, AI) in plain
   modules with no Phaser import. A scene reads that state, draws it, and sends input actions
   back. The rules then run under `node --test` without a browser, and a restart is just new
   state.
3. **Create one game from a config** with `type: Phaser.AUTO`, a size, a `scale` mode and a
   `scene` array. The first scene in the array (and any with `active: true`) starts on boot.
4. **One `Scene` subclass per screen** with a unique key. Reset run state in `init()`, queue
   assets in `preload()`, build objects in `create()`, step in `update(time, delta)`.
5. **Move between screens with the right verb** (`start`, `launch`, `run`, `switch`, `sleep`;
   see Patterns 4) and share data through `this.registry` or a scene's `events`.
6. **Pick where UI lives.** A score or health readout fits a parallel HUD scene. Text-heavy
   menus and settings work better as HTML over the canvas (`this.add.dom` or a plain overlay).
7. **Verify** with the build and the headless smoke check in [Verify](#verify).

## Patterns

### 1. Game config and boot

```js
// main.js: one Game owns the renderer, loop, cache and Scene Manager.
import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import PlayScene from './scenes/PlayScene.js';
import HudScene from './scenes/HudScene.js';

const config = {
  type: Phaser.AUTO,               // WebGL, Canvas only as a fallback
  parent: 'game',                  // id of the element that holds the canvas
  width: 800,
  height: 600,
  backgroundColor: '#1d1d28',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  dom: { createContainer: true },  // only if you use this.add.dom(); needs `parent`
  scene: [BootScene, PlayScene, HudScene], // later in the list = drawn on top
};

const game = new Phaser.Game(config);
Object.assign(window, { game }); // for the smoke check and console debugging (TS-safe)
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Verify · Gotchas · References
