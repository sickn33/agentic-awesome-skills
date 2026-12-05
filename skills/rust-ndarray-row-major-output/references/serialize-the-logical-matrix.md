# Serialize the logical matrix

The sink takes two dimensions and a flat row-major sequence. The fixture sends a two-by-three array, its transpose, and a view selecting every second column. Tested on Windows with Rust 1.99.1 and ndarray 0.17.2.

## Create a scratch crate

Save the manifest as `Cargo.toml`.

```toml
[package]
name = "ndarray-row-major-example"
version = "0.1.0"
edition = "2021"

[dependencies]
ndarray = "=0.17.2"
```

Save the Rust source as `src/main.rs`.

```rust
use ndarray::{array, s, ArrayView2};

fn with_row_major(view: ArrayView2<'_, u16>, write: impl FnOnce((usize, usize), &[u16])) {
    let contiguous = view.as_standard_layout();
    let values = contiguous.as_slice().expect("standard row-major layout");
    write(view.dim(), values);
}

fn verify(
    label: &str,
    view: ArrayView2<'_, u16>,
    expected_shape: (usize, usize),
    expected_values: &[u16],
) {
    with_row_major(view, |shape, values| {
        println!("{label} shape={shape:?} values={values:?}");
        assert_eq!(shape, expected_shape);
        assert_eq!(values, expected_values);
    });
}

fn main() {
    let pixels = array![[1_u16, 2, 3], [4, 5, 6]];
    verify("original", pixels.view(), (2, 3), &[1, 2, 3, 4, 5, 6]);

    let transposed = pixels.t();
    assert!(transposed.as_slice().is_none());
    assert_eq!(
        transposed.as_slice_memory_order(),
        Some([1, 2, 3, 4, 5, 6].as_slice())
    );
    verify("transpose", transposed, (3, 2), &[1, 4, 2, 5, 3, 6]);

    let strided = pixels.slice(s![.., ..;2]);
    assert!(strided.as_slice_memory_order().is_none());
    verify("strided", strided, (2, 2), &[1, 3, 4, 6]);

    let original_standard = pixels.as_standard_layout();
    let transposed = pixels.t();
    let transposed_standard = transposed.as_standard_layout();
    assert!(original_standard.is_view());
    assert!(transposed_standard.is_owned());
}
```

## Reproduce the physical order leaking into the output

In a scratch copy, replace the normalization in `with_row_major` with a memory-order slice.

```diff
-    let contiguous = view.as_standard_layout();
-    let values = contiguous.as_slice().expect("standard row-major layout");
+    let values = view.as_slice_memory_order().expect("contiguous layout");
```

Run these commands in the scratch crate.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The pinned dependencies must be present in Cargo's local cache. Populate it from the configured registry first if needed.

The transposed view was contiguous and reported shape `(3, 2)`. The sink received `[1, 2, 3, 4, 5, 6]` from the original physical layout. The value assertion failed and the executable exited 101.

## Verify row-major values

Restore the complete Rust block and rerun `cargo run --locked --offline`. All assertions passed.

```text
original shape=(2, 3) values=[1, 2, 3, 4, 5, 6]
transpose shape=(3, 2) values=[1, 4, 2, 5, 3, 6]
strided shape=(2, 2) values=[1, 3, 4, 6]
```

The standard layout borrowed the original values and owned the re-ordered transpose. The test also confirmed that the stepped view has no contiguous memory-order slice. The example does not measure large-array copies or verify any external writer.
