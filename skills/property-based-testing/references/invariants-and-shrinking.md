# Verify Interval Merging with Hypothesis Invariants and Shrinking

This self-contained Python `pytest` + `hypothesis` test demonstrates why property-based testing catches subtle boundary bugs that typical hand-written examples miss:

- `merge_intervals_buggy` overwrites `prev_end` with `end` instead of `max(prev_end, end)`, which passes tests on non-nested overlaps like `[(1, 3), (2, 5)]` (and even `[(0, 2), (0, 1)]`, which sorts to `[(0, 1), (0, 2)]`) but loses coverage on nested intervals with a later start such as `[(0, 2), (1, 1)]`.
- A bounded constructive strategy (`flatmap` with small integer ranges so overlaps and nesting occur frequently) catches the buggy version via an independent point-coverage oracle.
- The fixed implementation passes oracle equivalence, strict canonical disjoint ordering, idempotence, and input-reversal invariance with a pinned `@example([(0, 2), (1, 1)])` (confirmed to fail on the buggy version) and deterministic CI settings (`derandomize=True`).

## Run the test

Save this file as `test_interval_properties.py` in a scratch directory and run `pytest -v test_interval_properties.py`. Requires Python 3.11+, `hypothesis`, and `pytest`.

```python
from hypothesis import example, given, settings, strategies as st
import pytest


def merge_intervals_buggy(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    ordered = sorted(intervals)
    merged = [ordered[0]]
    for start, end in ordered[1:]:
        prev_start, prev_end = merged[-1]
        if start <= prev_end:
            # Bug: overwrites prev_end even when the new interval is nested inside prev
            merged[-1] = (prev_start, end)
        else:
            merged.append((start, end))
    return merged


def merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    ordered = sorted(intervals)
    merged = [ordered[0]]
    for start, end in ordered[1:]:
        prev_start, prev_end = merged[-1]
        if start <= prev_end:
            merged[-1] = (prev_start, max(prev_end, end))
        else:
            merged.append((start, end))
    return merged


interval_st = st.integers(-20, 20).flatmap(
    lambda start: st.integers(start, start + 15).map(lambda end: (start, end))
)
intervals_st = st.lists(interval_st, max_size=12)


def covered_points(intervals: list[tuple[int, int]]) -> set[int]:
    pts: set[int] = set()
    for start, end in intervals:
        pts.update(range(start, end + 1))
    return pts


def test_buggy_implementation_fails_coverage_invariant():
    # Confirm the pinned regression case itself exposes the overwrite bug
    regression = [(0, 2), (1, 1)]
    assert covered_points(merge_intervals_buggy(regression)) != covered_points(regression)

    @settings(derandomize=True, max_examples=200)
    @given(intervals_st)
    def prop(intervals):
        merged = merge_intervals_buggy(intervals)
        assert covered_points(merged) == covered_points(intervals)

    with pytest.raises(AssertionError):
        prop()


@settings(derandomize=True, max_examples=200)
@example([(0, 2), (1, 1)])
@given(intervals_st)
def test_fixed_merge_intervals_invariants(intervals):
    merged = merge_intervals(intervals)

    # 1. Exact coverage equivalence (oracle)
    assert covered_points(merged) == covered_points(intervals)

    # 2. Canonical form: strictly disjoint and sorted
    for (s1, e1), (s2, e2) in zip(merged, merged[1:]):
        assert s1 <= e1 < s2 <= e2

    # 3. Idempotence and order invariance
    assert merge_intervals(merged) == merged
    assert merge_intervals(list(reversed(intervals))) == merged
```

Expect both tests to pass deterministically. For larger domains (for example floating-point or 64-bit timestamp intervals), replace the integer point-set oracle with membership sampling at all interval endpoints and midpoints.
