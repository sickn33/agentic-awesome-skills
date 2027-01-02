---
name: "love2d-core"
description: "Builds and debugs LÖVE (Love2D) 11.x games in Lua: main.lua callbacks, conf.lua, fixed steps, crisp pixel-art scaling, love.filesystem saves and a scripted run."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/love2d-core/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# LÖVE (Love2D) Core

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/love2d-core/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/love2d-core). Match the project’s engine version. Test the smallest playable case before integrating.

Build and debug a LÖVE game. New code targets **LÖVE 11.5**, the current stable release;
12.0 is unreleased and changes APIs, so do not copy 12.0 examples into an 11.x game.

## When to use

- Starting a LÖVE game, or fixing its loop, timing, input, drawing, scaling, saving or
  screen flow.
- Any folder with `main.lua` calling `love.*`, a `conf.lua`, or a `.love` archive.

**When not to use:** Defold (also Lua, but `game.project` and `.script` files); physics
joints, shaders and networking beyond pointers; portable design owned by related skills.

## Workflow

1. **Read `conf.lua` first.** `t.version` names the target LÖVE version and `t.identity`
   the save folder. Keep the project's version; ask before porting between 0.10, 11 and 12.
2. **Load once, draw often.** Create images, fonts, canvases and sounds in `love.load` (or
   a loader), never inside `love.draw` or `love.update`.
3. **Simulate in steps.** Scale motion by `dt`; for physics, collisions or replays use the
   fixed-step accumulator below.
4. **Wrap world drawing in `push`/`pop`** and draw the HUD after `pop`, in screen space.
5. **Verify.** Run the example under a timeout. Read its output and open the screenshot
   in the save directory. Check actual controls and audio where supported. Be specific
   about what you ran and any untested hardware.

## A runnable example

In a new folder, save the first block as `conf.lua` and the second as `main.lua`. Use the
left and right keys. The example draws its own sprite and uses a separate save identity.

### conf.lua with an error-exit hook

```lua
function love.conf(t)
    t.version = "11.5"               -- warns when run on another LÖVE version
    t.identity = "love-skill-demo"           -- save folder name; set it before the first release
    t.window.width, t.window.height = 960, 540
end

-- Under --frames, print errors and exit 1 instead of showing the blue error screen.
-- conf.lua runs before main.lua, so this also catches syntax errors in main.lua.
local argv = table.concat(arg or {}, " ")
if argv:find("--frames", 1, true) or argv:find("--shot", 1, true) then
    function love.errorhandler(msg)
        print("ERROR: " .. tostring(msg) .. debug.traceback("", 2))
        return function() return 1 end
    end
end
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
