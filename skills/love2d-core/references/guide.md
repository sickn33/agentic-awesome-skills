# love2d-core

### main.lua with a fixed step and a scripted run

```lua
local STEP = 1 / 60
local acc = 0
local check = { frames = nil, shot = nil, count = 0 }
local W, H = 320, 180
local player, canvas
local cam = { x = 0, y = 0 }

function love.load(args)             -- args: command-line arguments after the game folder
    for i, a in ipairs(args) do
        if a == "--frames" then
            local n = tonumber(args[i + 1])
            assert(n and n > 0 and n % 1 == 0, "expected positive --frames count")
            check.frames = n
        elseif a == "--shot" then
            check.shot = assert(args[i + 1], "missing screenshot filename")
        end
    end
    assert(not check.shot or check.frames, "--shot needs --frames")
    love.graphics.setDefaultFilter("nearest", "nearest")
    canvas = love.graphics.newCanvas(W, H)
    player = { x = 100, y = 100, speed = 120 }            -- pixels per second
end

local function step(dt)
    local dx = (love.keyboard.isDown("right") and 1 or 0)
             - (love.keyboard.isDown("left") and 1 or 0)
    player.x = math.max(8, math.min(W - 8, player.x + dx * player.speed * dt))
end

function love.update(dt)
    if check.frames == check.count then
        print("RUN OK frames=" .. check.count .. " save=" .. love.filesystem.getSaveDirectory())
        check.frames = nil
        love.event.quit(0)
        return
    end
    if check.frames then dt = STEP end  -- repeatable scripted run
    acc = acc + math.min(dt, 0.25)   -- clamp stalls so the loop cannot spiral
    while acc >= STEP do
        step(STEP)
        acc = acc - STEP
    end
    check.count = check.count + 1
end

function love.draw()
    love.graphics.setCanvas(canvas)
    love.graphics.clear(0.1, 0.1, 0.12)
    love.graphics.push()
    love.graphics.translate(-math.floor(cam.x), -math.floor(cam.y))  -- whole pixels
    love.graphics.setColor(1, 0.7, 0.25)
    love.graphics.circle("fill", math.floor(player.x), math.floor(player.y), 8)
    love.graphics.pop()              -- every push needs a pop, even on an early return
    love.graphics.setColor(1, 1, 1)
    love.graphics.print("Move with left and right", 8, 8)  -- screen space
    love.graphics.setCanvas()

    local w, h = love.graphics.getDimensions()
    local s = math.max(1, math.floor(math.min(w / W, h / H)))  -- integer scale only
    love.graphics.draw(canvas, math.floor((w - W * s) / 2), math.floor((h - H * s) / 2), 0, s, s)
    if check.frames == check.count and check.shot then
        love.graphics.captureScreenshot(check.shot)
    end
end
```

Use `love.keypressed(key, scancode, isrepeat)` for one-off actions. Sample
`love.keyboard.isDown` inside `step` for held movement. Keep the direction keys
released for a stationary capture. For a replay, drive `step` from a fixed input trace.

For saves, write data with `love.filesystem.write("save.json", text)`. Read it with
`love.filesystem.read` and use your project's JSON decoder. Avoid executing saved data.

## The check to run

```sh
love --version
timeout 30 love . --frames 120 --shot frame.png; echo "exit=$?"
```

Expect `RUN OK` and exit 0; exit 1 prints the Lua error and traceback; exit 124 means the
game hung or the error hook is missing. The PNG is in the printed save directory, not the
project folder. On a Linux machine without a display, run `xvfb-run -a love . …`; if OpenAL
cannot open a sound device there, point `ALSA_CONFIG_PATH` at a file containing
`pcm.!default { type null }`.

## Gotchas

- **Pixel art looks blurry** → images default to linear filtering. Call
  `love.graphics.setDefaultFilter("nearest", "nearest")` before creating images, fonts or
  canvases (earlier objects keep `linear`), draw to a low-resolution canvas, scale it by a
  whole number, and round camera offsets.
- **`Maximum stack depth reached (more pushes than pops?)`** → a `push` without a matching
  `pop`, often skipped by an early `return` in `love.draw`. The stack survives across frames
  and holds 128 entries, so one unmatched `push` per frame fails about 128 frames (~2 s at
  60 fps) after the bad code first ran. `Minimum stack depth reached` is the reverse.
- **Save file missing from the project folder** → `love.filesystem.write` only writes to the
  save directory (`love.filesystem.getSaveDirectory()`, named by `t.identity`; on Linux
  `~/.local/share/love/<identity>`). The game folder is read-only. Changing `t.identity`
  after release orphans players' saves.
- **A module's state resets or is duplicated** → it was required with two spellings.
  `require("screens.menu")` and `require("screens/menu")` load two separate copies. Always
  use dotted paths from the game root.
- **Same "random" level every run** → LuaJIT's `math.random` is not seeded at startup, while
  `love.math.random` is. Use `love.math.random` (or `love.math.newRandomGenerator(seed)` for
  replayable runs).
- **Speed changes with frame rate, or objects tunnel after a stall** → scale by `dt`, clamp
  `dt`, and step physics and collisions at a fixed rate.
- **The game freezes on the blue error screen in a scripted run** → the default error
  handler waits for the user. Use the `conf.lua` hook above so errors print and exit 1.
- **Colours come out white or fully opaque** → 11.x colours are 0–1. `setColor(128, 234,
  255)` draws white; use `love.math.colorFromBytes(128, 234, 255)` for byte values.
- **Everything is tinted after one `setColor`** → colour is global state. Reset with
  `love.graphics.setColor(1, 1, 1)` before drawing images and text.
- **`love.conf` has no effect** → it must be in `conf.lua`, which runs before `main.lua`.
- **Holding a key fires `love.keypressed` once** → key repeat is off by default.
  `love.keyboard.setKeyRepeat(true)` enables it; repeats arrive with `isrepeat == true`.
- **Memory climbs and frames slow down** → `newFont`, `newImage` or `newCanvas` is called
  every frame. Create them once and reuse them.

## References

- Read `references/state-stack.md` when the game needs menus, pause overlays or several
  screens: a complete push/pop screen manager with delegated callbacks and example screens.

## Related skills

- `save-systems` — save formats, slots and migration; `input-systems` — rebinding and
  gamepads.
- `defold-core` — the other Lua engine in this catalog; `pygame-core` — the same loop in
  Python.

## Version notes

Example tested 2026-12-14 on Linux with the 11.5 AppImage, offscreen SDL driver and
null audio. The tests check screenshot output and nonzero exits for bad input or code.

- LÖVE 11.5 (2023-12-03) is the latest stable release; 12.0 has no stable release yet.
- The patterns, the check commands and the behaviour in Gotchas (filters, `require`
  spellings, seeding, push/pop errors across frames, save directory, error hook,
  `colorFromBytes`, key repeat) were run with the official LÖVE 11.5 x86_64 AppImage under
  Xvfb. Taken from the wiki only: `t.window.vsync` is a number since 11.0 and
  `love.math.colorFromBytes` arrived in 11.3.
- Sources: [LÖVE releases](https://github.com/love2d/love/releases),
  [love2d.org](https://love2d.org/), [11.5 `love.run`
  source](https://github.com/love2d/love/blob/11.5/src/modules/love/callbacks.lua),
  [love.filesystem](https://love2d.org/wiki/love.filesystem),
  [love.graphics.setDefaultFilter](https://love2d.org/wiki/love.graphics.setDefaultFilter),
  [Config Files](https://love2d.org/wiki/Config_Files).
