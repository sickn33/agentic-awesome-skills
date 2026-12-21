---
name: rust-dashmap-guard-scope
description: Diagnose Rust DashMap write contention caused by a held guard. Verify same-shard keys and preserve atomic updates with the entry API.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-02"
tags: [rust, dashmap, concurrency, locks, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8473c8cb559a530b2ce2455c5ebc232a44c2517f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2772. Code and third-party material have separate terms."
---

# Rust DashMap guard scope

## When to Use

- A DashMap operation stalls while the caller still owns a reference into the same map.
- Updating a different key can require the shard held by a read or write guard.
- Shortening a guard's lifetime must preserve an atomic update to one key.

## Prerequisites

- Identify the DashMap version and the exact operations producing and consuming guards.
- Trace guard ownership through temporaries, callbacks, and suspension points.
- Determine whether the operation needs an owned snapshot, one atomic key update, or a cross-key invariant.

## Workflow

1. **Find the live guard.** Locate where a value from `get`, `get_mut`, `entry`, or iteration stays in scope. Check whether the caller enters the same map again or suspends while holding it. Different keys can still use the same shard.
2. **Measure contention without blocking the fixture.** Use `try_get_mut` for the write and distinguish `Locked`, `Absent`, and `Present`. A locked shard is a contention result. Repeat the operation after the held guard drops.
3. **Shorten the guarded section.** Copy or clone the data needed outside the guard, then release it before another map operation, an awaited call, or a callback that can reenter the map.
4. **Keep single-key updates atomic.** Use an `entry` guard for the read and write of the same key when concurrent callers can update it. Perform the calculation and assignment inside its scope. Keep unrelated map operations and I/O outside that scope.
5. **Verify behavior under contention.** Assert that the blocked operation can proceed after release. Exercise concurrent callers of the affected update and check for lost updates. For operations spanning multiple keys, verify the synchronization that protects the full invariant.

## Example

Run [Release the shard guard](references/release-the-shard-guard.md). It deterministically chooses two different keys in one shard, observes a locked write while reading the other key, and verifies atomic increments from four workers.

## Limitations

- The fixture enables DashMap's `raw-api` feature to select a same-shard pair. The guarded operations and entry update use the normal APIs.
- A single `entry` guard protects one key's update. A cross-key invariant needs its own synchronization policy.
- The test observes contention through a nonblocking API. Check real async scheduling and throughput separately.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses synthetic in-memory values and local threads.
- Bound retry behavior when using the nonblocking APIs in an application. Handle contention according to the operation's deadline.
- Review which borrowed values escape a guard scope before changing the public return type or copying large entries.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Rust async patterns](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-async-patterns/SKILL.md)
- [DashMap::try_get_mut](https://docs.rs/dashmap/latest/dashmap/struct.DashMap.html#method.try_get_mut)
- [DashMap::entry](https://docs.rs/dashmap/latest/dashmap/struct.DashMap.html#method.entry)
