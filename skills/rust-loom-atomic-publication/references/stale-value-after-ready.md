# Model an atomic flag that can publish stale data

Save the blocks as `Cargo.toml` and `src/lib.rs` in a scratch directory. With dependencies cached, run `cargo generate-lockfile --offline`, then `cargo test --locked --offline --lib`. If necessary, `cargo fetch` can populate the cache from a trusted registry.

Each test uses the same model. The consumer checks an observation only after it sees `ready == true` and before joining the writer. The marked panic tests require a counterexample from the payload assertion.

```toml
[package]
name = "loom-atomic-publication-check"
version = "0.1.0"
edition = "2024"

[dev-dependencies]
loom = "=0.7.3"
```

```rust
#[cfg(test)]
mod tests {
    use loom::sync::Arc;
    use loom::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
    use loom::thread;

    struct Publication {
        value: AtomicUsize,
        ready: AtomicBool,
    }

    fn verify_publication(flag_store: Ordering, flag_load: Ordering) {
        loom::model(move || {
            let state = Arc::new(Publication {
                value: AtomicUsize::new(0),
                ready: AtomicBool::new(false),
            });
            let writer_state = Arc::clone(&state);
            let writer = thread::spawn(move || {
                writer_state.value.store(42, Ordering::Relaxed);
                writer_state.ready.store(true, flag_store);
            });
            if state.ready.load(flag_load) {
                assert_eq!(state.value.load(Ordering::Relaxed), 42, "published payload was stale");
            }
            writer.join().unwrap();
        });
    }

    #[test]
    #[should_panic(expected = "published payload was stale")]
    fn relaxed_flag_allows_stale_data() {
        verify_publication(Ordering::Relaxed, Ordering::Relaxed);
    }

    #[test]
    #[should_panic(expected = "published payload was stale")]
    fn release_without_acquire_allows_stale_data() {
        verify_publication(Ordering::Release, Ordering::Relaxed);
    }

    #[test]
    #[should_panic(expected = "published payload was stale")]
    fn acquire_without_release_allows_stale_data() {
        verify_publication(Ordering::Relaxed, Ordering::Acquire);
    }

    #[test]
    fn release_and_acquire_publish_the_data() {
        verify_publication(Ordering::Release, Ordering::Acquire);
    }
}
```

The failing model observes `ready == true` but reads the initial payload `0` instead of `42`. Changing either side alone still permits a stale read in this model. With `Release` on the flag store and `Acquire` on the flag load, the payload assertion succeeds across the explored executions.
