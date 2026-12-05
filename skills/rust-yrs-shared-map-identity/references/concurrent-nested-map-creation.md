# Compare two offline replicas that edit shared maps

Save the blocks as `Cargo.toml` and `src/main.rs` in a scratch directory. With dependencies in the local Cargo cache, run `cargo generate-lockfile --offline` and `cargo run --locked --offline`. If necessary, `cargo fetch` can populate the cache from a trusted registry.

Each pair creates its edits before exchanging updates. For readability the example exchanges full snapshots and replays each received update. The client IDs are distinct within every pair.

```toml
[package]
name = "yrs-shared-map-check"
version = "0.1.0"
edition = "2024"

[dependencies]
yrs = "=0.28.2"
```

```rust
use yrs::types::ToJson;
use yrs::updates::decoder::Decode;
use yrs::{Any, Doc, Map, MapPrelim, MapRef, Out, ReadTxn, StateVector, Transact, Update, any};

fn snapshot(doc: &Doc) -> Vec<u8> {
    doc.transact().encode_state_as_update_v1(&StateVector::default())
}

fn apply(doc: &Doc, update: &[u8]) {
    let update = Update::decode_v1(update).unwrap();
    doc.transact_mut().apply_update(update).unwrap();
}

fn sync(a: &Doc, b: &Doc) {
    let a_update = snapshot(a);
    let b_update = snapshot(b);
    apply(a, &b_update);
    apply(b, &a_update);
    apply(a, &b_update);
    apply(b, &a_update);
}

fn insert_new_nested(doc: &Doc, key: &str, value: &str) {
    let project = doc.get_or_insert_map("project");
    let mut txn = doc.transact_mut();
    let notes = project.insert(&mut txn, "notes", MapPrelim::default());
    notes.insert(&mut txn, key, value);
}

fn nested_notes(doc: &Doc) -> MapRef {
    let project = doc.get_or_insert_map("project");
    let txn = doc.transact();
    match project.get(&txn, "notes") {
        Some(Out::YMap(notes)) => notes,
        _ => panic!("nested notes map missing"),
    }
}

fn notes_json(doc: &Doc) -> Any {
    nested_notes(doc).to_json(&doc.transact())
}

fn verify_independent_nested_maps() {
    let a = Doc::with_client_id(1);
    let b = Doc::with_client_id(2);
    insert_new_nested(&a, "alpha", "from A");
    insert_new_nested(&b, "beta", "from B");
    assert_eq!(notes_json(&a), any!({"alpha": "from A"}));
    assert_eq!(notes_json(&b), any!({"beta": "from B"}));

    sync(&a, &b);
    let visible = notes_json(&a);
    assert_eq!(visible, notes_json(&b));
    assert_eq!(visible, any!({"beta": "from B"}));
}

fn verify_named_root() {
    let a = Doc::with_client_id(1);
    let b = Doc::with_client_id(2);
    let a_notes = a.get_or_insert_map("notes");
    let b_notes = b.get_or_insert_map("notes");
    a_notes.insert(&mut a.transact_mut(), "alpha", "from A");
    b_notes.insert(&mut b.transact_mut(), "beta", "from B");

    sync(&a, &b);
    let expected = any!({"alpha": "from A", "beta": "from B"});
    assert_eq!(a_notes.to_json(&a.transact()), expected);
    assert_eq!(b_notes.to_json(&b.transact()), expected);
}

fn verify_shared_nested_map() {
    let a = Doc::with_client_id(1);
    let b = Doc::with_client_id(2);
    let project = a.get_or_insert_map("project");
    project.insert(&mut a.transact_mut(), "notes", MapPrelim::default());
    apply(&b, &snapshot(&a));

    let a_notes = nested_notes(&a);
    let b_notes = nested_notes(&b);
    a_notes.insert(&mut a.transact_mut(), "alpha", "from A");
    b_notes.insert(&mut b.transact_mut(), "beta", "from B");

    sync(&a, &b);
    let expected = any!({"alpha": "from A", "beta": "from B"});
    assert_eq!(notes_json(&a), expected);
    assert_eq!(notes_json(&b), expected);
}

fn main() {
    verify_independent_nested_maps();
    verify_named_root();
    verify_shared_nested_map();
    println!("independent_nested=[beta] named_root=[alpha,beta] initialized_nested=[alpha,beta]");
}
```

With these client IDs both replicas keep only `beta` visible when each creates a fresh child under `project.notes`. Editing the named root or distributing the nested map before making offline edits keeps `alpha` and `beta` visible on both replicas, including after replay.
