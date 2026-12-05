# Keep one Rust ArcSwap configuration generation

Run in an empty Cargo project. A writer waits until the reader has obtained the first field. It publishes the new configuration and signals the reader. The fixture runs this interleaving with two loads and with one retained snapshot.

Save as `Cargo.toml`.

```toml
[package]
name = "arc-swap-snapshot-example"
version = "0.1.0"
edition = "2021"

[dependencies]
arc-swap = "=1.9.5"
```

Save as `src/main.rs`.

```rust
use arc_swap::ArcSwap;
use std::{
    sync::{mpsc, Arc},
    thread,
    time::Duration,
};

const WAIT: Duration = Duration::from_secs(5);

#[derive(Debug, PartialEq, Eq)]
struct Rules {
    mode: &'static str,
    batch: u32,
}

const OLD: Rules = Rules {
    mode: "steady",
    batch: 4,
};
const NEW: Rules = Rules {
    mode: "burst",
    batch: 16,
};

fn interleave_reload(separate_loads: bool) -> Rules {
    let published = ArcSwap::from_pointee(OLD);
    let (started, can_publish) = mpsc::channel();
    let (reloaded, can_continue) = mpsc::channel();
    let result = thread::scope(|scope| {
        let view = &published;
        scope.spawn(move || {
            can_publish.recv_timeout(WAIT).unwrap();
            view.store(Arc::new(NEW));
            reloaded.send(()).unwrap();
        });

        let snapshot = published.load_full();
        let mode = snapshot.mode;
        started.send(()).unwrap();
        can_continue.recv_timeout(WAIT).unwrap();
        let batch = if separate_loads {
            published.load().batch
        } else {
            snapshot.batch
        };
        Rules { mode, batch }
    });
    assert_eq!(*published.load_full(), NEW);
    result
}

fn main() {
    let mixed = interleave_reload(true);
    assert_eq!(
        mixed,
        Rules {
            mode: OLD.mode,
            batch: NEW.batch
        }
    );
    assert_ne!(mixed, OLD);
    assert_ne!(mixed, NEW);
    assert_eq!(interleave_reload(false), OLD);
    println!("One ArcSwap load kept each operation within one accepted configuration");
}
```

Run `cargo run`. The two-load operation reports mode `steady` with batch size `16`. A single owned snapshot reports mode `steady` with batch size `4`. A later fresh load in both cases observes mode `burst` with batch size `16`.
