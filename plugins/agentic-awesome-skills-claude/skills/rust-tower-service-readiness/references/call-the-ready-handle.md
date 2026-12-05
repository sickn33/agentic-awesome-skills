# Call the ready handle

The fixture wraps an in-memory service in Tower's concurrency limiter with capacity one. An invocation with `clone` reserves the only permit on the original service, then tries to call a fresh clone. The clone lacks the reservation, so the limiter rejects the call with a panic.

The normal invocation confirms a competing clone is pending while the original is ready. It transfers the prepared handle into the call, then checks additional requests on the replacement handle.

Create a scratch directory with a `src` subdirectory. Save both blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "tower-readiness-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["rt"] }
tower = { version = "=0.5.3", features = ["limit", "util"] }
```

```rust
use std::{convert::Infallible, future::poll_fn, task::Poll};
use tokio::runtime::Builder;
use tower::{limit::ConcurrencyLimit, service_fn, Service, ServiceExt};

fn limited() -> impl Service<u32, Response = u32, Error = Infallible> + Clone {
    ConcurrencyLimit::new(service_fn(|value| async move { Ok(value + 1) }), 1)
}

async fn call_unreserved_clone<S>(service: &S, request: u32) -> Result<u32, Infallible>
where
    S: Service<u32, Response = u32, Error = Infallible> + Clone,
{
    service.clone().call(request).await
}

async fn call_reserved<S>(service: &mut S, request: u32) -> Result<u32, Infallible>
where
    S: Service<u32, Response = u32, Error = Infallible> + Clone,
{
    let replacement = service.clone();
    let mut prepared = std::mem::replace(service, replacement);
    prepared.call(request).await
}

async fn verify_ready_calls() {
    let mut service = limited();
    service.ready().await.unwrap();

    let mut another = service.clone();
    let blocked = poll_fn(|cx| Poll::Ready(another.poll_ready(cx).is_pending())).await;
    assert!(blocked, "the first handle should hold the only permit");
    drop(another);

    assert_eq!(call_reserved(&mut service, 10).await.unwrap(), 11);
    service.ready().await.unwrap();
    assert_eq!(call_reserved(&mut service, 20).await.unwrap(), 21);
    assert_eq!(service.oneshot(30).await.unwrap(), 31);
    println!("competing handle was pending. Replies were 11, 21, and 31");
}

fn main() -> std::io::Result<()> {
    let run_broken = std::env::args().nth(1).as_deref() == Some("clone");
    Builder::new_current_thread().build()?.block_on(async {
        if run_broken {
            let mut service = limited();
            service.ready().await.unwrap();
            call_unreserved_clone(&service, 10).await.unwrap();
        } else {
            verify_ready_calls().await;
        }
    });
    Ok(())
}
```

Run the following from the scratch directory. Omit `--offline` if the pinned dependencies need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline -- clone
cargo run --locked --offline
```

The `clone` invocation exits nonzero after the Tower readiness check panics. Continue with the final command. It exits successfully after asserting the pending competitor and replies `11`, `21`, and `31`. The last reply uses `oneshot` on its own handle.
