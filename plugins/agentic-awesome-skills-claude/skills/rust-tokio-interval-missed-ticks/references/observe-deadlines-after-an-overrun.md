# Observe deadlines after an overrun

A 100 ms timer first ticks at its start. The fixture jumps the paused clock to 350 ms and records each subsequent tick as `(scheduled_ms, observed_ms)`. It compares the default interval with two explicit policies.

| Policy | Scheduled times in milliseconds | Observed times in milliseconds |
| --- | --- | --- |
| Default Burst | 100, 200, 300, 400 | 350, 350, 350, 400 |
| Skip | 100, 400, 500, 600 | 350, 400, 500, 600 |
| Delay | 100, 450, 550, 650 | 350, 450, 550, 650 |

Create a scratch directory with a `src` subdirectory. Save these blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "tokio-missed-ticks-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["test-util"] }
```

```rust
use tokio::{
    runtime::Builder,
    time::{self, Duration, Instant, MissedTickBehavior},
};

async fn observe(policy: Option<MissedTickBehavior>) -> [(u128, u128); 4] {
    let period = Duration::from_millis(100);
    let start = Instant::now();
    let mut timer = time::interval_at(start, period);
    if let Some(policy) = policy {
        timer.set_missed_tick_behavior(policy);
    }

    assert_eq!(timer.tick().await, start);
    time::advance(Duration::from_millis(350)).await;

    let mut outcomes = [(0, 0); 4];
    for (scheduled_ms, observed_ms) in &mut outcomes {
        *scheduled_ms = timer.tick().await.duration_since(start).as_millis();
        *observed_ms = Instant::now().duration_since(start).as_millis();
    }
    outcomes
}

async fn delayed_start() {
    let start = Instant::now();
    let period = Duration::from_millis(100);
    let mut timer = time::interval_at(start + period, period);
    assert_eq!(timer.tick().await.duration_since(start), period);
    assert_eq!(Instant::now().duration_since(start), period);
}

fn main() -> std::io::Result<()> {
    let runtime = Builder::new_current_thread()
        .enable_time()
        .start_paused(true)
        .build()?;

    let burst = runtime.block_on(observe(None));
    let skip = runtime.block_on(observe(Some(MissedTickBehavior::Skip)));
    let delay = runtime.block_on(observe(Some(MissedTickBehavior::Delay)));

    assert_eq!(burst, [(100, 350), (200, 350), (300, 350), (400, 400)]);
    assert_eq!(skip, [(100, 350), (400, 400), (500, 500), (600, 600)]);
    assert_eq!(delay, [(100, 350), (450, 450), (550, 550), (650, 650)]);
    runtime.block_on(delayed_start());

    println!("burst={burst:?} skip={skip:?} delay={delay:?}");
    Ok(())
}
```

Run these commands from the scratch directory. Omit `--offline` if the pinned dependencies need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

The default replays three scheduled deadlines at the same observed time. Both alternatives return one overdue tick, then use their respective schedules. The program also asserts that an interval created with a future first deadline begins at 100 ms.
