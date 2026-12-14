# Register Tokio waiters before checking the queue

Use a scratch Cargo project. The schedule gives each receiver an empty observation before two values are published. The first check leaves the futures unregistered. The second enables both before those observations. The final case polls the actual receive loop after a signal with no queued value.

Save as `Cargo.toml`.

```toml
[package]
name = "tokio-notify-waiter-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["sync"] }
```

Save as `src/main.rs`.

```rust
use std::{
    collections::VecDeque,
    future::Future,
    pin::{pin, Pin},
    sync::Mutex,
    task::{Context, Poll, Waker},
};
use tokio::sync::Notify;

#[derive(Default)]
struct Inbox {
    messages: Mutex<VecDeque<u32>>,
    changed: Notify,
}

impl Inbox {
    fn pop(&self) -> Option<u32> {
        self.messages.lock().unwrap().pop_front()
    }

    async fn recv(&self) -> u32 {
        let mut notified = pin!(self.changed.notified());
        loop {
            notified.as_mut().enable();
            if let Some(item) = self.pop() {
                return item;
            }
            notified.as_mut().await;
            notified.set(self.changed.notified());
        }
    }

    fn push(&self, item: u32) {
        self.messages.lock().unwrap().push_back(item);
        self.changed.notify_one();
    }
}

fn poll_once<F: Future>(future: Pin<&mut F>) -> Poll<F::Output> {
    future.poll(&mut Context::from_waker(Waker::noop()))
}

fn check_registration(register: bool) -> (Poll<()>, Option<u32>) {
    let inbox = Inbox::default();
    let mut first = pin!(inbox.changed.notified());
    let mut second = pin!(inbox.changed.notified());
    if register {
        assert!(!first.as_mut().enable());
        assert!(!second.as_mut().enable());
    }
    assert_eq!(inbox.pop(), None);
    assert_eq!(inbox.pop(), None);
    inbox.push(11);
    inbox.push(22);

    assert_eq!(poll_once(first.as_mut()), Poll::Ready(()));
    assert_eq!(inbox.pop(), Some(11));
    (poll_once(second.as_mut()), inbox.pop())
}

fn main() {
    assert_eq!(check_registration(false), (Poll::Pending, Some(22)));
    assert_eq!(check_registration(true), (Poll::Ready(()), Some(22)));

    let inbox = Inbox::default();
    inbox.changed.notify_one();
    let mut first = pin!(inbox.recv());
    let mut second = pin!(inbox.recv());
    assert_eq!(poll_once(first.as_mut()), Poll::Pending);
    assert_eq!(poll_once(second.as_mut()), Poll::Pending);
    inbox.push(11);
    inbox.push(22);
    assert_eq!(poll_once(first.as_mut()), Poll::Ready(11));
    assert_eq!(poll_once(second.as_mut()), Poll::Ready(22));
    assert_eq!(inbox.pop(), None);
    println!("Registration let both waiters progress and the receive loop handled an empty wake");
}
```

Run `cargo run`. Without registration, the second waiter is pending even though `22` is still queued. With registration it is ready. In the receive-loop case, a pending signal with no item is consumed and the future resets. After two values arrive, the two receivers return `11` and `22` and leave an empty queue.
