# game-feel

### 1. Screen shake from decaying trauma

Here the camera owns its local rotation and offset. Put follow and look-ahead on
a parent. Disable `ignore_rotation` on the camera to see roll, or leave it on if
the horizon should stay level.

```gdscript
# Godot 4.7–4.8. Measure elapsed time independently of slow motion.
extends Camera2D
@export_range(0.01, 10.0) var decay := 1.2
@export var max_offset := Vector2(12, 8)
@export var max_roll := 0.06
@export_range(0.0, 1.0) var strength := 0.7
var trauma := 0.0
var _t := 0.0
var _last := 0
var _rest: Vector2
var _angle: float

func _enter_tree() -> void:
    _rest = offset
    _angle = rotation

func add_trauma(amount: float) -> void:
    if trauma <= 0.0:
        _last = Time.get_ticks_usec()
    trauma = minf(trauma + maxf(0.0, amount), 1.0)

func _process(_delta: float) -> void:
    if trauma <= 0.0:
        return
    var now := Time.get_ticks_usec()
    var dt := (now - _last) / 1_000_000.0
    _last = now
    trauma = maxf(trauma - decay * dt, 0.0)
    var shake := trauma * trauma * strength
    _t += dt * 30.0
    offset = _rest + max_offset * Vector2(sin(_t * 1.7), sin(_t * 2.3)) * shake
    rotation = _angle + max_roll * shake * sin(_t * 1.1)

func _exit_tree() -> void:
    trauma = 0.0
    offset = _rest
    rotation = _angle
```

Unity: drive `CinemachineBasicMultiChannelPerlin` `AmplitudeGain`/`FrequencyGain` from
`trauma * trauma`, decaying with `Time.unscaledDeltaTime`; for one-off hits use a
`CinemachineImpulseSource` on the hitter and a `CinemachineImpulseListener` on the camera.

### 2. Hit-stop that survives overlapping hits

Use **one owner** for game speed. If a pause menu or slow-motion system already manages
it, add the effect there. These standalone examples keep the slowest speed until the last
deadline and restore the previous speed on exit. A hit during slow motion should never
speed up the game. For multiplayer, consider local visual feedback instead of slowing
the whole simulation.

```gdscript
# Godot 4.7–4.8. Attach once, not to every actor.
extends Node
var _until := 0
var _previous := 1.0

func hit_stop(duration := 0.08, slow := 0.05) -> void:
    if duration <= 0.0 or not is_inside_tree():
        return
    if _until == 0:
        _previous = Engine.time_scale
    _until = maxi(_until, Time.get_ticks_usec() + ceili(duration * 1_000_000))
    Engine.time_scale = minf(Engine.time_scale, maxf(slow, 0.0))

func _process(_delta: float) -> void:
    if _until > 0 and Time.get_ticks_usec() >= _until:
        _restore()

func _restore() -> void:
    if _until > 0:
        Engine.time_scale = _previous
        _until = 0

func _exit_tree() -> void:
    _restore()
```

```csharp
// Unity 6.3. Members of one active MonoBehaviour.
double until;
float previous;

public void HitStop(float duration = 0.08f, float slow = 0.05f) {
    if (!isActiveAndEnabled || duration <= 0f) return;
    if (until == 0) previous = Time.timeScale;
    until = System.Math.Max(until, Time.realtimeSinceStartupAsDouble + duration);
    Time.timeScale = Mathf.Min(Time.timeScale, Mathf.Max(0f, slow));
}

void Update() {
    if (until > 0 && Time.realtimeSinceStartupAsDouble >= until) Restore();
}

void Restore() {
    if (until == 0) return;
    Time.timeScale = previous;
    until = 0;
}

void OnDisable() => Restore();
```

### 3. Squash, stretch and overshoot

```gdscript
# Godot 4.7–4.8. Use on a visual child so collision stays unchanged.
extends Node2D
var _pop: Tween
var _base: Vector2

func pop() -> void:
    if _pop and _pop.is_valid():
        _pop.kill()
    else:
        _base = scale
    scale = _base * Vector2(1.25, 0.8)
    _pop = create_tween()
    _pop.tween_property(self, "scale", _base, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _exit_tree() -> void:
    if _pop and _pop.is_valid():
        _pop.kill()
        scale = _base
```

## Gotchas

- **Shaking the body instead of the camera** desyncs collision and aim. Shake the camera offset
  or a visual-only pivot.
- **Random offset every frame** buzzes like static. Use noise or summed sines under a decaying
  trauma value.
- **Hit-stop never ends**: Unity `WaitForSeconds` or a Godot timer without `ignore_time_scale`
  does not advance at time scale 0, and barely at 0.05. Wait in real time.
- **Overlapping hit-stops** (two hits 30 ms apart) let the first timer restore time during the
  second freeze. Share one deadline and restore the speed that was active before the first hit.
- **Shake freezes off-centre during hit-stop** when it decays with scaled delta. Decay with real
  time (Godot `Time.get_ticks_usec()`, Unity `Time.unscaledDeltaTime`).
- **UI and menu tweens crawl during hit-stop.** Godot `Tween.set_ignore_time_scale(true)`; Unity
  coroutines with `Time.unscaledDeltaTime`.
- **Time scale does not slow audio** in Godot or Unity, so a long freeze plays the impact sound
  over a frozen picture. Keep stops short or lower `AudioServer.playback_speed_scale` too.
- **Hit-stop on every frame of a held or multi-hit attack** locks the game. One per impact, and
  skip it on hits that land during an active stop.
- **Juice that never returns to rest** (scale drift, shake that does not decay) stops reading as
  feedback. Snap to the rest value at the end of every effect.
- **Over-juicing routine actions** causes nausea and hides real impacts. Footsteps get the small
  tier or nothing.
- **Feedback that blocks input.** Long freezes and uncancellable animations feel like lag; keep
  freezes under about 0.15 s and buffer input through them.
- **Flashing past the photosensitivity limit.** Large bright flashes must stay at or under three
  per second (WCAG 2.3.1), and a reduce-flashing option should replace them with a tint.

## References

- `references/feedback-recipes.md`: read when you need the easing cheat sheet, an eased pop for
  Unity without a tween package, flash, knockback, number-pop and particle recipes, or the
  per-engine binding summary (Godot, Unity, Phaser).

## Related skills

- `game-visuals` can help choose between an event burst and an ambient glint, keeping pickups distinct.
- In Phaser, use `phaser-core` for scene restarts. Cancel pending pickup tweens and reset
  the sound streak so a previous run cannot play a chime over the next one.
- `camera-systems`: owns follow and framing; this skill only writes the shake offset.
- `godot-animation`, `unity-animation`: the tween, AnimationPlayer and particle APIs.
- `audio-design`: the sound layer of each feedback bundle.
- `physics-tuning`: knockback forces and a stable timestep.
- `platformer`: jump feel controls that juice sits on top of.

## Version notes

Godot examples tested headless on 4.7.2 and 4.8 on 2026-12-14, and the flash shader rendered in all
three 4.8 renderers on 2026-12-27. Unity code needs a project check.

- Godot 4.7–4.8: `SceneTree.create_timer(time_sec, process_always, process_in_physics,
  ignore_time_scale)`, `Tween.set_ignore_time_scale()`, `Camera2D.ignore_rotation` (default
  `true`); `Engine.time_scale` scales `_process`/`_physics_process` delta, `Timer` and
  `SceneTreeTimer` but not audio (https://docs.godotengine.org/en/4.7/classes/class_engine.html).
- Unity 6.3 LTS with Cinemachine 3.1 (3.1.8 is the latest release, 23 November 2026):
  `CinemachineBasicMultiChannelPerlin`, `CinemachineImpulseSource`,
  `CinemachineImpulseListener` (https://packages.unity.com/com.unity.cinemachine).
- WCAG 2.2 success criterion 2.3.1, three flashes or below threshold
  (https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
- Trauma-based shake follows Squirrel Eiserloh's GDC 2016 talk "Math for Game Programmers:
  Juicing Your Cameras With Math".
