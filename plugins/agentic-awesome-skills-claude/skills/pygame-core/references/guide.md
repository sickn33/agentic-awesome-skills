# pygame-core

## A loop that can run headless

Save the example as `main.py` in a fresh pygame-ce project. It draws its own sprite.
Use the arrow keys to move. For an image file, call `pygame.image.load(path).convert_alpha()`
after opening the display.

```python
import argparse
import pygame

def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", type=int, default=0, help="quit after N frames (0 = run)")
    ap.add_argument("--shot", help="save the last frame to this PNG")
    args = ap.parse_args(argv)

    if args.frames < 0 or (args.shot and not args.frames):
        ap.error("use --shot with a positive --frames count")

    pygame.init()
    flags = 0 if pygame.display.get_driver() == "dummy" else pygame.SCALED
    screen = pygame.display.set_mode((320, 180), flags)
    clock = pygame.time.Clock()
    sprites = pygame.sprite.Group(Player((160, 90)))

    frame, running = 0, True
    while running:
        dt = min(clock.tick(60) / 1000, 0.05)          # clamp stalls (window drag, debugger)
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
        sprites.update(dt, pygame.key.get_pressed())
        screen.fill((18, 18, 28))
        sprites.draw(screen)
        pygame.display.flip()
        frame += 1
        if args.frames and frame >= args.frames:
            if args.shot:
                pygame.image.save(screen, args.shot)
            print(f"RUN OK frames={frame}")
            running = False
    pygame.quit()


class Player(pygame.sprite.Sprite):
    def __init__(self, pos):
        super().__init__()
        self.image = pygame.Surface((14, 14), pygame.SRCALPHA)
        pygame.draw.circle(self.image, "#ffbc55", (7, 7), 7)
        pygame.draw.circle(self.image, "#233041", (9, 5), 2)
        self.rect = self.image.get_frect(center=pos)   # FRect keeps sub-pixel positions
        self.speed = 120                               # pixels per second

    def update(self, dt, keys):
        move = pygame.Vector2(keys[pygame.K_RIGHT] - keys[pygame.K_LEFT],
                              keys[pygame.K_DOWN] - keys[pygame.K_UP])
        if move.length_squared():                      # zero vectors cannot be scaled
            move.scale_to_length(self.speed * dt)      # same speed on diagonals
        self.rect.move_ip(move)
        self.rect.clamp_ip(pygame.display.get_surface().get_rect())


if __name__ == "__main__":
    main()
```

Use `KEYDOWN` / `MOUSEBUTTONDOWN` events for one-off actions (jump, pause, click) and
`key.get_pressed()` for held movement. `pygame.SCALED` draws a small logical screen into a
larger window (handy for pixel art) and scales mouse events back to logical coordinates;
the docs still call it experimental.

## The check to run

```sh
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy python -m unittest -v
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy python main.py --frames 120 --shot frame.png
```

A unit test sets the same variables before `import pygame`, calls `pygame.init()` and
`pygame.display.set_mode((1, 1))` in `setUp` (so `convert_alpha()` works), feeds a fake key
snapshot and asserts on positions after a fixed number of `update(1 / 60, keys)` calls. The
PNG has the logical size (320×180 here), not the scaled window size. The dummy run proves
that the loop, loading and drawing work; it cannot show frame pacing or how input feels.

## Gotchas

- **Window freezes or shows "not responding"** → the event queue is not drained every frame.
  Call `pygame.event.get()` (or `pygame.event.pump()`) once per frame, including in menus and
  loading screens.
- **Game runs faster on a faster machine** → movement per frame instead of per second. Scale
  by `dt` from `clock.tick()`.
- **Objects jump or pass through walls after a window drag or a breakpoint** → the next
  `clock.tick()` returns the whole stall. Clamp it: `min(clock.tick(60) / 1000, 0.05)`.
- **Slow movement gets stuck or jitters** → `Rect` stores integers and truncates each
  update (`rect.x += 0.5` never moves). Use `get_frect()` / `FRect` (pygame-ce; groups
  and collision accept it) or keep a `Vector2` position and assign `rect.center` from it.
- **`ValueError: Can't normalize Vector of length zero`** (or `Cannot scale a vector with
  zero length`) → `normalize()` / `scale_to_length()` ran with no keys held. Check
  `length_squared()` first.
- **`pygame.error: No convert format has been set`** → `convert()` / `convert_alpha()` ran
  before `display.set_mode()`. Load images after opening the window.
- **Blits are slow** → images were never converted. Convert each one once at load.
- **`pygame.error: mixer not initialized`** on a server, in CI or on a machine without
  sound → `pygame.init()` does not raise when a module fails; it returns `(passed,
  failed)` and leaves the mixer off. Set `SDL_AUDIODRIVER=dummy` for headless runs, or check
  `pygame.mixer.get_init()` and skip audio.
- **Text rendering eats the frame budget** → `font.render` every frame. Cache the surface
  and re-render only when the string changes.
- **`import pygame` gives the wrong version, or `module 'pygame' has no attribute
  'version'`** → `pygame` and `pygame-ce` were both installed into one environment: they
  share the `pygame` folder, the last install wins, and removing either breaks the other.
  Try a clean virtual environment with only the intended package before changing the existing one.
- **Nothing appears** → no `display.flip()`, or `screen.fill()` runs after the drawing.
  Draw back to front: background, world, sprites, HUD.

## References

- Read [`references/sprites-and-collision.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/pygame-core/references/sprites-and-collision.md) when the game needs more than one `Group`:
  `GroupSingle` and `LayeredUpdates` z-order, circle and mask (pixel-perfect) collision,
  spritesheet slicing, frame animation, sound effects and music, and cached text.

## Related skills

- `input-systems`, `save-systems` — engine-neutral rebinding and persistence.
- `platformer`, `roguelike` — genre rules that bind to this loop.
- `love2d-core` — the same loop in LÖVE; `bevy-ecs` — when a project outgrows pygame.

## Version notes

Loop and movement tested on 2026-12-14.

- pygame-ce 2.5.8 (released 2026-08-09) is the latest release; it needs Python 3.10+ and
  ships wheels for CPython 3.10 to 3.15 and PyPy 3.11. It bundles SDL 2.32.10.
- Legacy pygame's latest release is 2.6.1 (2024-09-29). Its wheels stop at CPython 3.13, so
  on Python 3.14 and newer `pip install pygame` falls back to building the source archive.
- The standalone example uses pygame-ce 2.5.8. Tests cover movement, invalid frame counts
  and a PNG captured with SDL dummy drivers.
- Sources: [pygame-ce on PyPI](https://pypi.org/project/pygame-ce/),
  [pygame-ce releases](https://github.com/pygame-community/pygame-ce/releases),
  [pygame-ce docs](https://pyga.me/docs/), [pygame on PyPI](https://pypi.org/project/pygame/).
