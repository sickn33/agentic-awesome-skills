# Remove a node with external lookups

A plan stores nodes in a petgraph graph and maintains application-key lookups by name. Removing the middle node leaves a retained name, an unaffected edge, and a stale raw index to check. The fixture ran on Windows with Rust 1.99.1 and petgraph 0.8.3.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "petgraph-index-example"
version = "0.1.0"
edition = "2021"

[dependencies]
petgraph = { version = "=0.8.3", default-features = false, features = ["std", "stable_graph"] }
```

Save this program as `src/main.rs`.

```rust
use petgraph::graph::NodeIndex;
use petgraph::stable_graph::StableDiGraph as PlanGraph;
use std::collections::HashMap;

#[derive(Default)]
struct Plan {
    graph: PlanGraph<&'static str, ()>,
    by_name: HashMap<&'static str, NodeIndex>,
}

impl Plan {
    fn add(&mut self, name: &'static str) -> NodeIndex {
        assert!(!self.by_name.contains_key(name));
        let index = self.graph.add_node(name);
        self.by_name.insert(name, index);
        index
    }

    fn remove(&mut self, name: &str) -> Option<&'static str> {
        let index = self.by_name.remove(name)?;
        self.graph.remove_node(index)
    }

    fn resolve(&self, name: &str) -> Option<&'static str> {
        let index = *self.by_name.get(name)?;
        self.graph.node_weight(index).copied()
    }
}

fn main() {
    let mut plan = Plan::default();
    let input = plan.add("read");
    let middle = plan.add("transform");
    let tail = plan.add("publish");
    plan.graph.add_edge(input, tail, ());
    plan.graph.add_edge(middle, tail, ());

    assert_eq!(plan.remove("transform"), Some("transform"));
    let published = plan.resolve("publish");
    let removed_slot = plan.graph.node_weight(middle).copied();
    println!("after removal: publish={published:?} removed_slot={removed_slot:?}");

    assert_eq!(published, Some("publish"));
    assert_eq!(removed_slot, None);
    assert!(plan.graph.find_edge(input, tail).is_some());
    assert_eq!(plan.resolve("transform"), None);

    let inserted = plan.add("notify");
    let recycled = plan.graph.node_weight(middle).copied();
    println!(
        "after insertion: reused_slot={} old_index={recycled:?}",
        inserted == middle
    );

    assert_eq!(inserted, middle);
    assert_eq!(recycled, Some("notify"));
    assert_eq!(plan.resolve("transform"), None);
    assert_eq!(plan.resolve("notify"), Some("notify"));
    assert_eq!(plan.resolve("publish"), Some("publish"));
}
```

## Reproduce the lost lookup

In a scratch copy, replace the graph type import.

```diff
-use petgraph::stable_graph::StableDiGraph as PlanGraph;
+use petgraph::graph::DiGraph as PlanGraph;
```

Run these commands from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

On a fresh machine populate Cargo's cache with `cargo generate-lockfile` and `cargo fetch --locked` before running offline.

The compact graph reported `publish=None removed_slot=Some("publish")` after removing `transform`. The graph had moved `publish` while the application map retained its old index. The assertion on that lookup failed with exit code 101.

## Verify the retained node and reused slot

Restore the stable graph import and rerun `cargo run --locked --offline`. The example passed and printed the following lines.

```text
after removal: publish=Some("publish") removed_slot=None
after insertion: reused_slot=true old_index=Some("notify")
```

The retained edge still resolved. Both before and after reinsertion, the application lookup for `transform` returned `None`. The raw index had a new occupant after reinsertion, which shows why the application maintained its own lookup. This fixture does not test persistence or concurrent graph mutation.
