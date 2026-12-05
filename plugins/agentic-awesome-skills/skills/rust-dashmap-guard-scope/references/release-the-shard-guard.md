# Release a DashMap shard guard before the next operation

Run in a scratch Cargo project. The fixture searches three distinct keys in a map with two shards, so two must share a shard. It compares a nonblocking write while a read guard lives with the same write after the guard drops. A separate concurrent check increments one entry under the entry API.

Save as `Cargo.toml`.

```toml
[package]
name = "dashmap-guard-scope-example"
version = "0.1.0"
edition = "2021"

[dependencies]
dashmap = { version = "=6.2.1", features = ["raw-api"] }
```

Save as `src/main.rs`.

```rust
use dashmap::{try_result::TryResult, DashMap};
use std::thread;

fn check_guard_scope() {
    let map = DashMap::<u32, u32>::with_shard_amount(2);
    let (read_key, write_key) = [(1, 2), (1, 3), (2, 3)]
        .into_iter()
        .find(|(left, right)| map.determine_map(left) == map.determine_map(right))
        .expect("two of three distinct keys must share one of two shards");
    assert_ne!(read_key, write_key);
    map.insert(read_key, 3);
    map.insert(write_key, 7);

    let snapshot = {
        let read_guard = map.get(&read_key).unwrap();
        assert!(matches!(map.try_get_mut(&write_key), TryResult::Locked));
        *read_guard
    };
    assert_eq!(snapshot, 3);

    let mut writable = map.try_get_mut(&write_key).unwrap();
    *writable += 1;
    drop(writable);
    assert_eq!(*map.get(&write_key).unwrap(), 8);
    assert!(matches!(map.try_get_mut(&99), TryResult::Absent));
}

fn check_entry_update() {
    const WORKERS: u32 = 4;
    const PER_WORKER: u32 = 100;
    let counts: DashMap<&str, u32> = DashMap::new();

    thread::scope(|scope| {
        for _ in 0..WORKERS {
            scope.spawn(|| {
                for _ in 0..PER_WORKER {
                    let mut count = counts.entry("completed").or_insert(0);
                    *count += 1;
                }
            });
        }
    });

    assert_eq!(*counts.get("completed").unwrap(), WORKERS * PER_WORKER);
}

fn main() {
    check_guard_scope();
    check_entry_update();
    println!("Releasing the guard allowed the other write and every increment was retained");
}
```

Run `cargo run`. The first write attempt reports `Locked`, even though it targets a different key. Once the read scope ends, the write increments the existing value and the absent key reports `Absent`. Four workers then complete 100 increments each through the entry API. The final count is exactly 400.
