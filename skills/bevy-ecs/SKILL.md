---
name: "bevy-ecs"
description: "Builds and debugs Bevy 0.20 games in Rust: components, Query and Commands systems, schedules, States, observers and headless tests."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/bevy-ecs/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Bevy ECS

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/bevy-ecs/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/bevy-ecs). Match the project’s engine version. Test the smallest playable case before integrating.

Structure and debug a Bevy game around its ECS. New code targets **Bevy 0.20** (`bevy =
"0.20"`, which resolves to the latest 0.20.x patch). Bevy breaks APIs in every minor
release, so the version the project pins decides which syntax is right.

## When to use

- Wiring an `App`, defining components and resources, writing systems, ordering them,
  gating them on state or timers, or passing data with messages and observers.
- Fixing query-conflict panics, entities that seem missing, order bugs, or code copied from
  an older Bevy release.

**When not to use:** rendering pipelines, custom shaders, UI layout and audio are outside
this skill; AI and generation algorithms go to `game-ai` / `procedural-gen`.

## Workflow

1. **Read the pinned version first.** `Cargo.toml` gives the requirement and `Cargo.lock`
   the resolved `bevy` version. Keep it; a minor-release migration is a separate task that
   follows that release's migration guide. Never mix snippets from two minors. Bevy 0.20
   needs Rust 1.97.1 or newer (check `rustc --version`). Keep toolchain changes local to the project and confirm any installation first.
2. **Model the data.** Per-entity data is a `#[derive(Component)]`; one-of-a-kind data
   (score, settings) is a `#[derive(Resource)]`. Spawn entities as tuples of components;
   required components fill in the rest (`commands.spawn(Camera2d)` adds `Transform`,
   `Camera` and friends).
3. **Write systems as plain functions** whose parameters declare access: `Query<D, F>`,
   `Res`/`ResMut`, `Commands`, `MessageReader`/`MessageWriter`, `Single`. Systems with
   non-conflicting access run in parallel, in no guaranteed order.
4. **Order only what must be ordered** (`.chain()`, `.before`/`.after`, `SystemSet`s) and
   gate with `run_if`. Group features into `Plugin`s. Scale motion by `time.delta_secs()`
   or put it in `FixedUpdate`.
5. **Verify.** Review build scripts and dependencies in a trusted project before running Cargo. Run `cargo check`, then `cargo test` with a headless `App` test (pattern
   below) for each rule you changed, then `cargo run` and read the first panic: Bevy
   reports conflicting system parameters when a schedule first runs, with an error code
   and a link. For visual changes, inspect the running game or a capture from the target
   build. Report what you verified. Compilation alone cannot check a rendered scene.

## Patterns

### Spawning and filtering

```rust
#[derive(Component)]
struct Player;
#[derive(Component)]
struct Velocity(Vec2);

fn setup(mut commands: Commands) {
    commands.spawn(Camera2d);
    commands.spawn((Player, Velocity(Vec2::new(150.0, 0.0)), Transform::default()));
}

fn move_players(time: Res<Time>, mut q: Query<(&Velocity, &mut Transform)>) {
    for (v, mut t) in &mut q {
        t.translation += v.0.extend(0.0) * time.delta_secs();
    }
}

// Two &mut Transform queries in one system must be provably disjoint.
fn separate(
    mut players: Query<&mut Transform, With<Player>>,
    mut others: Query<&mut Transform, Without<Player>>,
) { /* ... */ }
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
