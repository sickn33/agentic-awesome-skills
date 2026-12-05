# Restore source order after a Rayon bridge

The source yields `summary` and then `detail`. Two Rayon workers transform the text. A test-only channel lets the first send wait until the second send has succeeded, so the receiver obtains position 1 before position 0. The timeout turns an unmet scheduling assumption into a test failure.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "rayon-par-bridge-order-example"
version = "0.1.0"
edition = "2021"

[dependencies]
rayon = "=1.12.0"
```

Save this program as `src/main.rs`.

```rust
use rayon::prelude::*;
use rayon::ThreadPoolBuilder;
use std::sync::{mpsc, Mutex};
use std::time::Duration;

fn main() {
    let input = ["summary", "detail"];
    let pool = ThreadPoolBuilder::new().num_threads(2).build().unwrap();
    let (finished_tx, finished_rx) = mpsc::channel();
    let (later_sent_tx, later_sent_rx) = mpsc::channel();
    let later_sent_rx = Mutex::new(later_sent_rx);

    pool.install(|| {
        input
            .into_iter()
            .enumerate()
            .par_bridge()
            .for_each(|(position, value)| {
                if position == 0 {
                    later_sent_rx
                        .lock()
                        .unwrap()
                        .recv_timeout(Duration::from_secs(10))
                        .expect("the second work item should finish first");
                }

                finished_tx
                    .send((position, value.to_ascii_uppercase()))
                    .unwrap();

                if position == 1 {
                    later_sent_tx.send(()).unwrap();
                }
            });
    });
    drop(finished_tx);
    let mut completed: Vec<_> = finished_rx.into_iter().collect();
    let completed_positions: Vec<_> = completed.iter().map(|(position, _)| *position).collect();
    println!("completion order: {completed_positions:?}");
    assert_eq!(completed_positions, [1, 0]);

    completed.sort_unstable_by_key(|(position, _)| *position);
    let output: Vec<_> = completed.into_iter().map(|(_, value)| value).collect();
    println!("published order: {output:?}");
    assert_eq!(output, ["SUMMARY", "DETAIL"]);

    let mut indexed = Vec::new();
    pool.install(|| {
        input
            .par_iter()
            .map(|value| value.to_ascii_uppercase())
            .collect_into_vec(&mut indexed);
    });
    assert_eq!(indexed, output);
}
```

## Reproduce publication in completion order

In a scratch copy, change `let mut completed` to `let completed` and replace the position sort as shown.

```diff
-    completed.sort_unstable_by_key(|(position, _)| *position);
+    // Publish directly in receiver order.
```

Run from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The commands require the pinned dependencies in Cargo's local cache. Populate it from the configured registry first if needed.

On Windows with Rust 1.99.1 and Rayon 1.12.0, the fixture printed `completion order: [1, 0]` and `published order: ["DETAIL", "SUMMARY"]`. The assertion on the published sequence failed with exit code 101.

## Verify the ordered result

Restore the complete Rust block and rerun `cargo run --locked --offline`. The same forced completion order now produced the expected publication sequence.

```text
completion order: [1, 0]
published order: ["SUMMARY", "DETAIL"]
```

The indexed collection for the same array matched the restored output. This test covers an explicit worker-result channel. The direct iteration or collection order of a bridged iterator has no source-order guarantee. The test does not profile a real stream or implement a bounded streaming reorder buffer.
