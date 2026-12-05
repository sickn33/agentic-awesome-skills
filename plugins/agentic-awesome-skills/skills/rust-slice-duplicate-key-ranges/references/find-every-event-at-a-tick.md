# Find every event at a tick

Several events can share a tick. The lookup accepts an ascending slice and returns a borrowed subslice with all matching payloads. The tests ran on Windows with Rust 1.99.1 and use only the standard library.

## Create a scratch fixture

Save the following block as `main.rs`.

```rust
#[derive(Clone, Copy)]
struct Event {
    tick: u64,
    label: &'static str,
}

fn matching(events: &[Event], tick: u64) -> &[Event] {
    let first = events.partition_point(|event| event.tick < tick);
    let after_last = events.partition_point(|event| event.tick <= tick);
    &events[first..after_last]
}

#[cfg(test)]
mod tests {
    use super::*;

    fn labels(events: &[Event]) -> Vec<&'static str> {
        events.iter().map(|event| event.label).collect()
    }

    #[test]
    fn returns_every_event_at_the_tick_in_source_order() {
        let events = [
            Event {
                tick: 3,
                label: "preceding",
            },
            Event {
                tick: 8,
                label: "north",
            },
            Event {
                tick: 8,
                label: "south",
            },
            Event {
                tick: 8,
                label: "west",
            },
            Event {
                tick: 11,
                label: "following",
            },
        ];
        assert_eq!(labels(matching(&events, 8)), ["north", "south", "west"]);
        assert_eq!(labels(matching(&events, 3)), ["preceding"]);
        assert_eq!(labels(matching(&events, 11)), ["following"]);
        for missing in [0, 6, 12] {
            assert!(matching(&events, missing).is_empty());
        }
    }

    #[test]
    fn handles_empty_input_and_repeated_maximum_keys() {
        assert!(matching(&[], u64::MAX).is_empty());
        let events = [
            Event {
                tick: u64::MAX,
                label: "first",
            },
            Event {
                tick: u64::MAX,
                label: "last",
            },
        ];
        assert_eq!(labels(matching(&events, u64::MAX)), ["first", "last"]);
    }
}
```

## Reproduce the dropped records

In a scratch copy, replace the body of `matching` with the following variant.

```diff
-    let first = events.partition_point(|event| event.tick < tick);
-    let after_last = events.partition_point(|event| event.tick <= tick);
-    &events[first..after_last]
+    match events.binary_search_by_key(&tick, |event| event.tick) {
+        Ok(index) => &events[index..index + 1],
+        Err(index) => &events[index..index],
+    }
```

Compile and run the tests in PowerShell.

```powershell
rustc --edition 2021 --test .\main.rs -o .\fixture.exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
.\fixture.exe
```

Both tests failed with exit code 101. The ordinary duplicate lookup returned `["west"]` instead of `["north", "south", "west"]`. The maximum-key lookup returned `["last"]` instead of `["first", "last"]`. Any valid single match would still lose the other records.

## Verify both boundaries

Restore the complete Rust block, rebuild, and rerun. Both tests passed. The duplicate payloads stayed in source sequence, unique keys still returned one event, and the missing and empty cases returned empty slices. Repeated `u64::MAX` keys also passed without calculating a successor.

The fixture verifies equal-key selection within an already sorted slice. It does not build an index, check arbitrary interval policies, or benchmark the lookup.
