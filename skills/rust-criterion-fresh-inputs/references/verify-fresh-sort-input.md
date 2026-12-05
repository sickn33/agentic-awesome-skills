# Verify a fresh input for each sort

An in-place sort changes `[9, 1, 7, 3]` to `[1, 3, 7, 9]`. Reusing the same array makes the next iteration observe sorted input. The second benchmark supplies a fresh copy from its setup closure on every iteration.

Create a scratch directory with a `benches` subdirectory. Save these blocks as `Cargo.toml` and `benches/fresh_inputs.rs`.

```toml
[package]
name = "criterion-fresh-inputs-example"
version = "0.1.0"
edition = "2021"

[dev-dependencies]
criterion = { version = "=0.8.2", default-features = false, features = ["cargo_bench_support"] }

[[bench]]
name = "fresh_inputs"
harness = false
```

```rust
use criterion::{BatchSize, Criterion};
use std::{hint::black_box, time::Duration};

const INPUT: [u32; 4] = [9, 1, 7, 3];
const SORTED: [u32; 4] = [1, 3, 7, 9];

fn sort_with_checks(values: &mut [u32; 4]) {
    assert_eq!(*values, INPUT, "iteration received mutated input");
    black_box(&mut *values).sort_unstable();
    assert_eq!(*values, SORTED);
}

fn main() {
    let mut criterion = Criterion::default()
        .without_plots()
        .warm_up_time(Duration::from_millis(100))
        .measurement_time(Duration::from_millis(250))
        .sample_size(10)
        .configure_from_args();

    criterion.bench_function("reused_input", |bencher| {
        let mut reused = INPUT;
        bencher.iter(|| sort_with_checks(&mut reused));
    });

    criterion.bench_function("fresh_input", |bencher| {
        bencher.iter_batched_ref(|| INPUT, sort_with_checks, BatchSize::NumIterations(64));
    });

    criterion.final_summary();
}
```

Run the following from the scratch directory. Omit `--offline` if you need to fetch the pinned dependency and its transitive packages.

```text
cargo generate-lockfile --offline
cargo bench --locked --offline --bench fresh_inputs -- '^reused_input$'
cargo bench --locked --offline --bench fresh_inputs -- '^fresh_input$'
```

The reused benchmark exits nonzero during warm-up with an assertion showing the already sorted array. Continue with the fresh-input command. It exits successfully after checking the expected pre-sort and post-sort values throughout warm-up and sampling.

The setup returns a copy of a fixed array and the batch holds at most 64 inputs. The assertions are deliberate diagnostic work. Remove them from any timed routine intended to compare sort performance.
