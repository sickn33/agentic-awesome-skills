---
name: rust-criterion-fresh-inputs
description: Fix Rust Criterion benchmarks that reuse mutated input across iterations. Keep per-iteration setup outside timing and verify the work starts from the intended state.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, criterion, benchmarking, performance]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/197436a6645a1e73837e8ac130fabd9b5d0666ca/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2822. Code and third-party material have separate terms."
---

# Rust Criterion Fresh Inputs

## When to Use

- A Criterion benchmark sorts, drains, consumes, or otherwise modifies its input.
- Warm-up changes the state of later samples and the benchmark measures a different workload.
- Cloning, allocation, or data generation is being measured even though the intended metric is the operation alone.

## Prerequisites

- The benchmark target, its Criterion version, and the stateful operation under measurement.
- A repeatable starting input and an assertion that identifies it before the operation.
- A scratch benchmark or a dedicated filter to isolate the validation workload.

## 1. Check what each timed iteration receives

- Locate where the input is created and where it changes. Values initialized outside `Bencher::iter` can be reused for every call within that loop.
- Name the workload clearly. Unsorted input, sorted input, and partially sorted input can exercise different paths.
- Assert the input state temporarily and run the benchmark through warm-up and measurement. A mode that executes the routine once can miss reuse.
- Record the observed input and expected input before comparing timing numbers.

## 2. Define setup and timing boundaries

- Use `iter_batched_ref` when the operation mutates a borrowed value. Create or clone the starting state in the setup closure.
- Use `iter_batched` when the routine consumes its input by value. Check which copies, allocations, and destructor behavior belong inside the measured operation.
- Keep within a memory budget. Select a smaller batch for large fixtures and account for changes in measurement overhead.
- When allocation or setup belongs in the intended workload, include it in the timed routine and preserve that choice across comparisons.

## 3. Verify and measure

- Make the smallest deterministic fixture fail if a later iteration receives mutated state.
- Exercise the corrected benchmark over multiple iterations. Assert the expected starting and ending values.
- Remove temporary correctness assertions from the timed path before collecting performance evidence. Keep them in a standalone functional test or a dedicated diagnostic benchmark.
- Hold fixture size, distribution, Criterion configuration, and Cargo profile constant when comparing implementations.

## Example

Run [Verify a fresh input for each sort](references/verify-fresh-sort-input.md). The reused-input benchmark fails during warm-up. The batched benchmark verifies freshly prepared data throughout the run.

## Limitations

- The fixture includes assertions in its timed routine to diagnose state reuse. Its timing numbers describe the diagnostic only.
- Input generation can change cache behavior even outside the measured interval. Validate the benchmark against the real workload before drawing performance conclusions.

## Safety and Side Effects

- Use a scratch Cargo target directory. Criterion writes benchmark output and can update saved local baselines.
- Keep diagnostic workloads small so validation stays within expected memory and CPU use.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Performance Engineer](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/performance-engineer/SKILL.md)
- [Criterion Bencher timing methods](https://docs.rs/criterion/0.8.2/criterion/struct.Bencher.html)
- [Criterion BatchSize](https://docs.rs/criterion/0.8.2/criterion/enum.BatchSize.html)
- [Criterion timing loops guide](https://bheisler.github.io/criterion.rs/book/user_guide/timing_loops.html)
