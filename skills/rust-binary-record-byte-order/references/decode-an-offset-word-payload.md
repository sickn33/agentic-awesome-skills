# Decode an offset word payload

This sample contains two big-endian words after a one-byte header. The selected bytes have the correct length but deliberately start at an unaligned address. A second fixture puts the same payload at an aligned address and checks its interpretation on a little-endian host. The tests ran on Windows with Rust 1.99.1 and bytemuck 1.25.2.

## Create a scratch crate

Save the manifest as `Cargo.toml`.

```toml
[package]
name = "binary-record-byte-order-example"
version = "0.1.0"
edition = "2021"

[dev-dependencies]
bytemuck = "=1.25.2"
```

Save the Rust block as `src/lib.rs`.

```rust
#[derive(Debug, PartialEq, Eq)]
pub struct PartialWord {
    pub trailing_bytes: usize,
}

pub fn decode_words(payload: &[u8]) -> Result<Vec<u32>, PartialWord> {
    let words = payload.chunks_exact(4);
    let trailing_bytes = words.remainder().len();
    if trailing_bytes != 0 {
        return Err(PartialWord { trailing_bytes });
    }

    Ok(words
        .map(|word| {
            let bytes = word.try_into().expect("chunks_exact yields four bytes");
            u32::from_be_bytes(bytes)
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use bytemuck::PodCastError;
    use std::mem::align_of;

    #[repr(C, align(8))]
    struct Fixture<const N: usize>([u8; N]);

    const BYTES: [u8; 9] = [0x41, 0, 0, 0, 0x01, 0x12, 0x34, 0x56, 0x78];

    #[test]
    fn borrowed_native_cast_requires_alignment() {
        let bytes = Fixture(BYTES);
        let payload = &bytes.0[1..];
        assert_ne!((payload.as_ptr() as usize) % align_of::<u32>(), 0);
        assert_eq!(
            bytemuck::try_cast_slice::<u8, u32>(payload),
            Err(PodCastError::TargetAlignmentGreaterAndInputNotAligned)
        );
    }

    #[test]
    fn decodes_big_endian_words_after_the_header() {
        let bytes = Fixture(BYTES);
        let words = decode_words(&bytes.0[1..]).unwrap();
        assert_eq!(words, [1, 0x1234_5678]);
    }

    #[test]
    #[cfg(target_endian = "little")]
    fn aligned_native_cast_does_not_decode_wire_order() {
        let bytes = Fixture([0, 0, 0, 0x01, 0x12, 0x34, 0x56, 0x78]);
        let native = bytemuck::try_cast_slice::<u8, u32>(&bytes.0).unwrap();
        assert_eq!(native, [0x0100_0000, 0x7856_3412]);
        assert_eq!(decode_words(&bytes.0), Ok(vec![1, 0x1234_5678]));
    }

    #[test]
    fn distinguishes_empty_payloads_from_partial_words() {
        assert_eq!(decode_words(&[]), Ok(Vec::new()));
        assert_eq!(
            decode_words(&[0; 6]),
            Err(PartialWord { trailing_bytes: 2 })
        );
    }
}
```

## Reproduce the borrowed-view failure

In a scratch copy, replace the decoder call in `decodes_big_endian_words_after_the_header`.

```diff
-        let words = decode_words(&bytes.0[1..]).unwrap();
+        let words = bytemuck::try_cast_slice::<u8, u32>(&bytes.0[1..]).unwrap();
```

Run both commands from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo test --locked --offline
```

The pinned dependency must be available in the Cargo cache. Populate the cache from the configured registry first if needed.

The replaced call returned `TargetAlignmentGreaterAndInputNotAligned`. The test panicked on that error and Cargo exited 101, with three other tests passing. The aligned case independently demonstrated that a successful native cast sees `0x0100_0000` and `0x7856_3412` on the tested host.

## Verify the decoder

Restore the full Rust block and rerun `cargo test --locked --offline`. All four tests passed. The decoder produced `[1, 0x1234_5678]` for both source alignments, accepted an empty payload, and reported two trailing bytes for a six-byte payload.

The fixture tests payload decoding after selection. The surrounding header parser, large allocations, and non-Windows targets are outside the test.
