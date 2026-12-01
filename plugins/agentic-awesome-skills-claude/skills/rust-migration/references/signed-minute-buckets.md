# Differential Test for Signed Minute Buckets

This example ports a Python helper that assigns epoch seconds to the minute starting at or before the timestamp. The caller supplies a signed 64-bit integer. The divisor is always positive.

Save the following as `baseline.py` in a new scratch directory. It uses the original Python behavior to generate the fixture.

```python
from pathlib import Path


def minute_bucket(seconds: int) -> int:
    return seconds // 60


timestamps = (0, 59, 60, -1, -59, -60, -61, -(2**63), 2**63 - 1)
rows = "".join(f"{seconds}\t{minute_bucket(seconds)}\n" for seconds in timestamps)
Path("minute-buckets.tsv").write_text(rows, encoding="utf-8")
```

In the same directory, save this candidate and its differential test as `buckets.rs`.

```rust
fn minute_bucket(seconds: i64) -> i64 {
    seconds.div_euclid(60)
}

#[test]
fn matches_original() {
    let rows = include_str!("minute-buckets.tsv");
    assert!(!rows.is_empty(), "baseline fixture is empty");
    for row in rows.lines() {
        let (seconds, expected) = row.split_once('\t').unwrap();
        let seconds: i64 = seconds.parse().unwrap();
        let expected: i64 = expected.parse().unwrap();
        assert_eq!(minute_bucket(seconds), expected, "seconds = {seconds}");
    }
}
```

Generate the baseline and build the test with Python 3 and the Rust compiler.

```sh
python baseline.py
rustc --test buckets.rs
```

Run the generated binary with `./buckets` on Unix or `.\buckets.exe` in PowerShell. The code uses the standard libraries and writes only the fixture and test build outputs in the scratch directory.

To check that the fixture catches drift, change the candidate to `seconds / 60`, rebuild, and rerun without regenerating the fixture. At `-1`, Rust's signed division rounds toward zero and produces `0`. The original Python result is `-1`. Restore `seconds.div_euclid(60)` and rerun. With this positive divisor, Euclidean division reproduces the original floor division for the signed 64-bit input range. [Rust signed integer division](https://doc.rust-lang.org/std/primitive.i64.html#method.div_euclid)

In an application, route these inputs through the public caller or installed binding as well. This example covers the arithmetic contract after parsing. CLI arguments, error formats, and packaging require their own tests.
