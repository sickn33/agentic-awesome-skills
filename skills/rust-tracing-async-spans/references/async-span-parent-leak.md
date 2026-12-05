# Verify event parents across an async suspension

Save the blocks as `Cargo.toml` and `src/main.rs` in a scratch directory. With dependencies in the local Cargo cache, run `cargo generate-lockfile --offline` and `cargo run --locked --offline`. If needed, `cargo fetch` can populate the cache from the project's trusted registry.

The request waits until a background future logs an event and releases a oneshot channel. The first branch is polled first. The test needs no timers, network, or log formatting.

```toml
[package]
name = "tracing-async-span-check"
version = "0.1.0"
edition = "2024"

[dependencies]
tokio = { version = "=1.54.1", features = ["macros", "rt", "sync"] }
tracing = "=0.1.44"
tracing-subscriber = { version = "=0.3.23", default-features = false, features = ["registry"] }
```

```rust
use std::sync::{Arc, Mutex};
use tokio::sync::oneshot;
use tracing::{Event, Instrument, Subscriber};
use tracing_subscriber::{
    Layer, Registry,
    layer::{Context, SubscriberExt},
    registry::LookupSpan,
};

type TraceEvent = (&'static str, Option<&'static str>);

struct Capture(Arc<Mutex<Vec<TraceEvent>>>);

impl<S> Layer<S> for Capture
where
    S: Subscriber + for<'a> LookupSpan<'a>,
{
    fn on_event(&self, event: &Event<'_>, context: Context<'_, S>) {
        let target = event.metadata().target();
        if target.starts_with("fixture.") {
            let parent = context.event_span(event).map(|span| span.metadata().name());
            self.0.lock().unwrap().push((target, parent));
        }
    }
}

#[derive(Clone, Copy)]
enum SpanMode {
    GuardAcrossAwait,
    InstrumentedFuture,
}

async fn exercise(mode: SpanMode) {
    let request = tracing::info_span!(parent: None, "request");
    let (release, wait) = oneshot::channel::<()>();
    let request_work = async {
        tracing::info!(target: "fixture.request_begin", "begin");
        wait.await.expect("background should release the request");
        tracing::info!(target: "fixture.request_done", "done");
    };
    let background = async {
        tracing::info!(target: "fixture.background", "tick");
        release.send(()).unwrap();
    };
    match mode {
        SpanMode::GuardAcrossAwait => {
            let incorrect = async {
                let _entered = request.enter();
                request_work.await;
            };
            tokio::join!(biased; incorrect, background);
        }
        SpanMode::InstrumentedFuture => {
            tokio::join!(biased; request_work.instrument(request), background);
        }
    }
}

fn captured(mode: SpanMode) -> Vec<TraceEvent> {
    let events = Arc::new(Mutex::new(Vec::new()));
    let subscriber = Registry::default().with(Capture(Arc::clone(&events)));
    let runtime = tokio::runtime::Builder::new_current_thread().build().unwrap();
    tracing::subscriber::with_default(subscriber, || runtime.block_on(exercise(mode)));
    Arc::try_unwrap(events).unwrap().into_inner().unwrap()
}

fn main() {
    let old = captured(SpanMode::GuardAcrossAwait);
    let fixed = captured(SpanMode::InstrumentedFuture);
    assert_eq!(
        old,
        [
            ("fixture.request_begin", Some("request")),
            ("fixture.background", Some("request")),
            ("fixture.request_done", Some("request")),
        ],
    );
    assert_eq!(
        fixed,
        [
            ("fixture.request_begin", Some("request")),
            ("fixture.background", None),
            ("fixture.request_done", Some("request")),
        ],
    );
    println!("guard_across_await={old:?}");
    println!("instrumented_future={fixed:?}");
}
```

The guard across the wait incorrectly attributes the background event to `request`. Future instrumentation leaves that event at the root and preserves the request parent for both request events.
