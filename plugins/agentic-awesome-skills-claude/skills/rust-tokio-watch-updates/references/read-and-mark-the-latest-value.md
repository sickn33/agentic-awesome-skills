# Read and mark the latest value

A receiver starts with `0`. The fixture publishes `1`, waits for `changed()`, then publishes `2` before the subscriber snapshots the value. This deliberately creates the ordering that can occur when a producer sends a new value between notification and read.

The first loop sees `[2, 2]` because `borrow()` reads `2` while leaving it unseen. The corrected loop sees `[2]` because `borrow_and_update()` reads and marks `2` together. A startup case publishes `7` before the initial snapshot to check the same behavior before any notification. A separate case checks that the receiver can observe the final unseen value `4` before `changed()` returns an error.

Create a scratch directory with a `src` subdirectory. Save the two blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "tokio-watch-updates-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["rt", "sync"] }
```

```rust
use tokio::{runtime::Builder, sync::watch};

async fn observe(snapshot: impl Fn(&mut watch::Receiver<u32>) -> u32) -> Vec<u32> {
    let (sender, mut receiver) = watch::channel(0);
    assert_eq!(*receiver.borrow(), 0);
    assert!(!receiver.has_changed().unwrap());

    sender.send(1).unwrap();
    receiver.changed().await.unwrap();
    sender.send(2).unwrap();

    let mut observed = vec![snapshot(&mut receiver)];
    drop(sender);
    while receiver.changed().await.is_ok() {
        observed.push(snapshot(&mut receiver));
    }
    observed
}

async fn observe_startup(snapshot: impl Fn(&mut watch::Receiver<u32>) -> u32) -> Vec<u32> {
    let (sender, mut receiver) = watch::channel(0);
    sender.send(7).unwrap();
    let mut observed = vec![snapshot(&mut receiver)];
    drop(sender);
    while receiver.changed().await.is_ok() {
        observed.push(*receiver.borrow_and_update());
    }
    observed
}

async fn final_snapshot() -> u32 {
    let (sender, mut receiver) = watch::channel(0);
    sender.send(3).unwrap();
    sender.send(4).unwrap();
    drop(sender);

    receiver.changed().await.unwrap();
    let value = *receiver.borrow_and_update();
    assert!(receiver.changed().await.is_err());
    value
}

fn main() -> std::io::Result<()> {
    let runtime = Builder::new_current_thread().build()?;
    let repeated = runtime.block_on(observe(|receiver| *receiver.borrow()));
    let marked = runtime.block_on(observe(|receiver| *receiver.borrow_and_update()));
    let startup_repeated = runtime.block_on(observe_startup(|receiver| *receiver.borrow()));
    let startup_marked = runtime.block_on(observe_startup(|receiver| *receiver.borrow_and_update()));
    let final_value = runtime.block_on(final_snapshot());

    assert_eq!(repeated, [2, 2]);
    assert_eq!(marked, [2]);
    assert_eq!(startup_repeated, [7, 7]);
    assert_eq!(startup_marked, [7]);
    assert_eq!(final_value, 4);
    println!("borrow={repeated:?} borrow_and_update={marked:?} final={final_value}");
    println!("startup_borrow={startup_repeated:?} startup_borrow_and_update={startup_marked:?}");
    Ok(())
}
```

Run the following from the scratch directory. Omit `--offline` if the pinned packages need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

A successful run prints `borrow=[2, 2] borrow_and_update=[2] final=4` and `startup_borrow=[7, 7] startup_borrow_and_update=[7]`. Both the startup read and the loop read can leave a publication unseen when they use plain `borrow()`.
