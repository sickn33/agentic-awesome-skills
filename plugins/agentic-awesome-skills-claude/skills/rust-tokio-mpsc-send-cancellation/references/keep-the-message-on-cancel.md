# Keep a Tokio mpsc message on cancellation

Use an empty Cargo project. Each case fills a one-slot channel before racing the operation against cancellation. The biased polling order lets the attempt check capacity first. A drop counter tracks the only owned payload.

Save as `Cargo.toml`.

```toml
[package]
name = "tokio-mpsc-send-cancellation-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["rt", "sync", "macros"] }
```

Save as `src/main.rs`.

```rust
use std::{
    future::{pending, ready, Future},
    sync::{
        atomic::{AtomicUsize, Ordering::Relaxed},
        Arc,
    },
};
use tokio::{runtime::Builder, sync::mpsc};

#[derive(Debug)]
enum Work {
    Occupied,
    Payload(Tracked),
}

#[derive(Debug)]
struct Tracked {
    id: u32,
    drops: Arc<AtomicUsize>,
}

impl Drop for Tracked {
    fn drop(&mut self) {
        self.drops.fetch_add(1, Relaxed);
    }
}

fn payload(drops: &Arc<AtomicUsize>) -> Work {
    Work::Payload(Tracked {
        id: 42,
        drops: Arc::clone(drops),
    })
}

async fn legacy_drop() -> usize {
    let drops = Arc::new(AtomicUsize::new(0));
    let (sender, mut receiver) = mpsc::channel(1);
    sender.try_send(Work::Occupied).unwrap();

    tokio::select! {
        biased;
        result = sender.send(payload(&drops)) => panic!("unexpected send: {result:?}"),
        _ = ready(()) => {}
    }

    assert!(matches!(receiver.try_recv(), Ok(Work::Occupied)));
    assert!(matches!(
        receiver.try_recv(),
        Err(mpsc::error::TryRecvError::Empty)
    ));
    drops.load(Relaxed)
}

#[derive(Debug)]
enum Rejected<T> {
    Cancelled(T),
    Closed(T),
}

async fn enqueue<T>(
    sender: &mpsc::Sender<T>,
    value: T,
    cancel: impl Future<Output = ()>,
) -> Result<(), Rejected<T>> {
    tokio::select! {
        biased;
        reservation = sender.reserve() => match reservation {
            Ok(permit) => {
                permit.send(value);
                Ok(())
            }
            Err(_) => Err(Rejected::Closed(value)),
        },
        _ = cancel => Err(Rejected::Cancelled(value))
    }
}

async fn check_reservation() {
    let drops = Arc::new(AtomicUsize::new(0));
    let (sender, mut receiver) = mpsc::channel(1);
    sender.try_send(Work::Occupied).unwrap();

    let Err(Rejected::Cancelled(unsent)) = enqueue(&sender, payload(&drops), ready(())).await
    else {
        panic!("a full channel should return the cancelled payload");
    };
    assert!(matches!(&unsent, Work::Payload(tracked) if tracked.id == 42));
    assert_eq!(drops.load(Relaxed), 0);
    assert!(matches!(receiver.try_recv(), Ok(Work::Occupied)));
    assert!(matches!(
        receiver.try_recv(),
        Err(mpsc::error::TryRecvError::Empty)
    ));

    enqueue(&sender, unsent, pending()).await.unwrap();
    let received = receiver.try_recv().unwrap();
    assert!(matches!(&received, Work::Payload(tracked) if tracked.id == 42));
    assert!(matches!(
        receiver.try_recv(),
        Err(mpsc::error::TryRecvError::Empty)
    ));
    assert_eq!(drops.load(Relaxed), 0);
    drop(received);
    assert_eq!(drops.load(Relaxed), 1);

    receiver.close();
    let Err(Rejected::Closed(unsent)) = enqueue(&sender, payload(&drops), pending()).await else {
        panic!("a closed receiver should return the unsent payload");
    };
    assert!(matches!(&unsent, Work::Payload(tracked) if tracked.id == 42));
    assert_eq!(drops.load(Relaxed), 1);
}

fn main() {
    Builder::new_current_thread()
        .build()
        .unwrap()
        .block_on(async {
            assert_eq!(legacy_drop().await, 1);
            check_reservation().await;
        });
    println!("Cancelled reservation returned its payload, retry delivered once, and close returned the value");
}
```

Run `cargo run`. The first branch drops its pending send and increments the counter while the channel still contains only its original entry. The reservation branch returns payload 42 without dropping it. A retry sends that payload once. Closing the receiver returns a new unsent payload without dropping it before the caller receives it.
