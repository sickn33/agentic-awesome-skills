# Recording gameplay footage (Bevy 0.20)

Save a clip of a running game as an MP4 or GIF with even motion. Original example compiled, run and measured
against Bevy 0.20.1 on Linux on 2026-12-27.

Contents: pick a method · the recorder · frame size · encode and check · `EasyScreenRecordPlugin`

Record only the authorized game window. Exclude private overlays and get consent before capturing other people or their audio. Use an unused output path for each take.

## Pick a method

- **Trailer, store page, GIF, or anything scripted:** the recorder below. Game code stays as it
  is. Clips are silent.
- **A person playing, or sound needed:** a screen recorder such as OBS. The recorder below runs
  as fast or slow as the machine renders, so nobody can play along with it.
- **A quick clip for a bug report on Linux or macOS:** Bevy's own `EasyScreenRecordPlugin`, if
  its limits (last section) don't matter.

## The recorder

A screenshot per frame is not enough. Saving a PNG takes time, Bevy's clock keeps running
meanwhile, and the clip jerks: objects that should move 8 px per frame moved 4 to 56 px. So drive
the clock. `TimeUpdateStrategy::FixedTimesteps(n)` advances every update by exactly `n` fixed
steps, which makes one update one video frame for `Update`, `FixedUpdate` and `AnimationPlayer`.

```rust
// src/footage.rs
use bevy::{
    app::AppExit,
    prelude::*,
    render::view::screenshot::{Screenshot, save_to_disk},
    time::TimeUpdateStrategy,
};

const DIR: &str = "target/footage";
const FPS: u32 = 30;
const FIXED_HZ: u32 = 60; // must be a multiple of FPS; Bevy's default, 64, is not
const FRAMES: u32 = 90; // 3 seconds
const SKIP: u32 = 30; // updates before frame 0; raise it if textures pop in

pub fn footage_plugin(app: &mut App) {
    std::fs::create_dir_all("target").expect("create target directory");
    std::fs::create_dir(DIR).expect("choose a fresh frame folder for this take");
    app.insert_resource(Time::<Fixed>::from_hz(FIXED_HZ.into()))
        .insert_resource(TimeUpdateStrategy::FixedTimesteps(FIXED_HZ / FPS))
        .add_systems(Last, record);
}

fn record(
    mut commands: Commands,
    pending: Query<(), With<Screenshot>>,
    mut updates: Local<u32>,
    mut exit: MessageWriter<AppExit>,
) {
    let update = *updates;
    *updates += 1;
    if update < SKIP {
        return;
    }
    let frame = update - SKIP;
    if frame < FRAMES {
        commands
            .spawn(Screenshot::primary_window())
            .observe(save_to_disk(format!("{DIR}/{frame:04}.png")));
    } else if pending.is_empty() {
        exit.write(AppExit::Success); // every PNG is on disk
    }
}
```

Add `footage::footage_plugin` only for a `--record` argument, after any `Time::<Fixed>` the game
sets. Also chain `.set(RenderPlugin { synchronous_pipeline_compilation: recording, ..default() })`
onto `DefaultPlugins`, or things with a new material are missing from their first frames.

- **`ManualDuration` is not enough.** At the default 64 Hz, `FixedUpdate` runs two or three
  times per 30 fps frame, so objects moved there still jerk (7 to 11.5 px instead of 8).
- **Don't pause time while a screenshot is pending.** Several can be in flight at once, and the
  extra zero-delta updates break per-update code and divisions by `delta_secs()`.
- **60 Hz changes a 64 Hz game slightly.** If its own rate matters, use an FPS that divides that
  rate: a 50 Hz game records at 25 or 50.
- **To start in a state,** add `record.run_if(resource_exists::<Rolling>)` and insert your own
  `Rolling` resource in `OnEnter(GameState::Playing)`. With `in_state` the app would never exit
  if the player dies before the last frame.
- **Nobody is at the keyboard.** Script the input, and seed any random numbers:

```rust
// app.add_systems(PreUpdate, demo_input.after(bevy::input::InputSystems))
fn demo_input(time: Res<Time>, mut keys: ResMut<ButtonInput<KeyCode>>) {
    if time.elapsed_secs() < 2.0 {
        keys.press(KeyCode::ArrowRight);
    } else {
        keys.release(KeyCode::ArrowRight);
    }
}
```

## Frame size

Frames have the window's physical size, so a HiDPI screen gives 2x, and a window that is covered
or too big for the screen can give black or smaller frames. For an exact size on any screen,
render the camera to an image, then spawn `Screenshot(target.0.clone())` in `record`:

```rust
// use bevy::camera::{ImageRenderTarget, RenderTarget};
// use bevy::render::render_resource::TextureFormat;
#[derive(Resource)]
struct Target(RenderTarget);

// In PostStartup, or right after the camera is spawned.
fn render_to_image(
    mut commands: Commands,
    mut images: ResMut<Assets<Image>>,
    camera: Single<Entity, With<Camera>>,
) {
    let format = TextureFormat::Rgba8UnormSrgb;
    let handle = images.add(Image::new_target_texture(1920, 1080, format, None));
    // 1.5 keeps the view and UI size of a 1280x720 window. Screenshot::image(handle)
    // assumes 1.0 and gives black frames with any other value.
    let target = RenderTarget::Image(ImageRenderTarget { handle, scale_factor: 1.5 });
    // Without IsDefaultUiCamera all UI is missing from the footage.
    commands.entity(*camera).insert((target.clone(), IsDefaultUiCamera));
    commands.insert_resource(Target(target));
}
```

## Encode and check

```bash
# MP4. Without the bt709 tags, players show pure red as orange-red.
ffmpeg -n -framerate 30 -i target/footage/%04d.png -c:v libx264 -crf 18 \
  -vf "scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart clip.mp4

# GIF. Its frame times are whole hundredths of a second, so record at FPS 20 or 10, not 30.
ffmpeg -n -framerate 20 -i target/footage/%04d.png \
  -vf "scale=640:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" clip.gif
```

Count the PNGs, look at a few, and log one constant-speed object's `x` in `record`: it must
change by the same amount every frame. A seamless loop is exactly one period long, without the
repeat of its first frame.

## `EasyScreenRecordPlugin`

It is in the `bevy_dev_tools` crate behind its `screenrecording` feature, which `bevy` itself
doesn't expose, and needs the x264 library to build. Limits in 0.20.1:

- **Anything moved in `FixedUpdate` stands still for the whole clip.** Movement in `Update` can
  too, unless its systems run `.after(EasyScreenRecordSystems)`.
- Not on Windows, where it only logs a warning.
- `Space` starts and stops it by default. Set `toggle` if the game uses that key.
- It writes a raw RGB `.h264` that browsers don't play. Wait for "finished processing video" in
  the log, then run `ffmpeg -n -i in.h264 -pix_fmt yuv420p out.mp4`.
