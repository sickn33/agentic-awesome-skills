# Recover a lagging Tokio broadcast receiver

Use an isolated Cargo binary. A single publisher commits each increment to the in-memory total before sending it. With capacity two, three unread updates force the receiver to observe a gap. The first case reproduces a loop that drops out on the receive error. The second catches the gap and refreshes from the authoritative revision.

Save as `Cargo.toml`.

```toml
[package]
name = "tokio-broadcast-recovery-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["rt", "sync"] }
```

Save as `src/main.rs`.

```rust
use tokio::{
    runtime::Builder,
    sync::broadcast::{self, error::RecvError},
};

#[derive(Clone, Copy, Debug)]
struct Update {
    revision: u64,
    increment: u64,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
struct Total {
    revision: u64,
    count: u64,
}

impl Total {
    fn apply(&mut self, update: Update) {
        assert_eq!(update.revision, self.revision + 1);
        self.revision = update.revision;
        self.count += update.increment;
    }
}

fn publish(sender: &broadcast::Sender<Update>, source: &mut Total, increment: u64) {
    let update = Update {
        revision: source.revision + 1,
        increment,
    };
    source.apply(update);
    sender.send(update).unwrap();
}

#[derive(Debug, PartialEq, Eq)]
enum Received {
    Resynced(u64),
    Covered(u64),
    Applied(u64),
    Closed,
}

async fn receive(
    receiver: &mut broadcast::Receiver<Update>,
    local: &mut Total,
    source: &Total,
) -> Received {
    match receiver.recv().await {
        Ok(update) if update.revision <= local.revision => Received::Covered(update.revision),
        Ok(update) => {
            local.apply(update);
            Received::Applied(update.revision)
        }
        Err(RecvError::Lagged(skipped)) => {
            *local = *source;
            Received::Resynced(skipped)
        }
        Err(RecvError::Closed) => Received::Closed,
    }
}

async fn exits_on_lag() {
    let (sender, mut receiver) = broadcast::channel(2);
    for revision in 1..=3 {
        sender.send(revision).unwrap();
    }
    drop(sender);

    let mut revisions = Vec::new();
    while let Ok(revision) = receiver.recv().await {
        revisions.push(revision);
    }
    assert!(revisions.is_empty());
    println!("The original loop stopped before consuming either retained revision");
}

async fn resyncs_and_keeps_receiving() {
    let (sender, mut receiver) = broadcast::channel(2);
    let mut source = Total::default();
    let mut local = Total::default();
    for increment in [2, 3, 5] {
        publish(&sender, &mut source, increment);
    }

    assert_eq!(
        receive(&mut receiver, &mut local, &source).await,
        Received::Resynced(1)
    );
    assert_eq!((local.revision, local.count), (3, 10));
    for revision in [2, 3] {
        assert_eq!(
            receive(&mut receiver, &mut local, &source).await,
            Received::Covered(revision)
        );
    }
    assert_eq!((local.revision, local.count), (3, 10));

    publish(&sender, &mut source, 7);
    drop(sender);
    assert_eq!(
        receive(&mut receiver, &mut local, &source).await,
        Received::Applied(4)
    );
    assert_eq!((local.revision, local.count), (4, 17));
    assert_eq!(
        receive(&mut receiver, &mut local, &source).await,
        Received::Closed
    );
    println!(
        "Resynced one missed revision, skipped two covered updates, applied revision 4, and closed"
    );
}

fn main() {
    Builder::new_current_thread()
        .build()
        .unwrap()
        .block_on(async {
            exits_on_lag().await;
            resyncs_and_keeps_receiving().await;
        });
}
```

Run `cargo run`. The original loop sees no revisions even though two remain. The recovery path reports one skipped update, restores revision `3` at count `10`, and consumes revisions `2` and `3` without changing the count. After the last sender drops, it applies the queued revision `4` to reach count `17`, then observes `Closed`.
