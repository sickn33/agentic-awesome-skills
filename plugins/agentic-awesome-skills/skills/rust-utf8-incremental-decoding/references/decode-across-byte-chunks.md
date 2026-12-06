# Decode UTF-8 across Rust byte chunks

Run in an empty Cargo project. A short text record includes a two-byte accented character and a four-byte symbol. The correct path keeps one decoder across chunks, reserves capacity, and finalizes on EOF.

Save as `Cargo.toml`.

```toml
[package]
name = "utf8-incremental-decoding-example"
version = "0.1.0"
edition = "2021"

[dependencies]
encoding_rs = "=0.8.42"
```

Save as `src/main.rs`.

```rust
use encoding_rs::{Decoder, DecoderResult, UTF_8};

const INPUT: &[u8] = "row:café 📦\n".as_bytes();
const EXPECTED: &str = "row:café 📦\n";

fn old_decode(chunks: &[&[u8]]) -> String {
    chunks
        .iter()
        .map(|chunk| String::from_utf8_lossy(chunk))
        .collect()
}

#[derive(Debug, PartialEq, Eq)]
enum DecodeError {
    Malformed,
    Capacity,
}

fn append_chunk(
    decoder: &mut Decoder,
    chunk: &[u8],
    output: &mut String,
    last: bool,
) -> Result<(), DecodeError> {
    let additional = decoder
        .max_utf8_buffer_length_without_replacement(chunk.len())
        .ok_or(DecodeError::Capacity)?;
    output
        .try_reserve(additional)
        .map_err(|_| DecodeError::Capacity)?;
    match decoder.decode_to_string_without_replacement(chunk, output, last) {
        (DecoderResult::InputEmpty, read) if read == chunk.len() => Ok(()),
        (DecoderResult::Malformed(..), _) => Err(DecodeError::Malformed),
        _ => Err(DecodeError::Capacity),
    }
}

fn decode(chunks: &[&[u8]]) -> Result<String, DecodeError> {
    let mut output = String::new();
    let mut decoder = UTF_8.new_decoder_without_bom_handling();
    for chunk in chunks {
        append_chunk(&mut decoder, chunk, &mut output, false)?;
    }
    append_chunk(&mut decoder, &[], &mut output, true)?;
    Ok(output)
}

fn main() {
    let chunks: Vec<_> = INPUT.chunks(2).collect();
    let lossy = old_decode(&chunks);
    assert_ne!(lossy, EXPECTED);
    assert!(lossy.contains('\u{fffd}'));

    for size in 1..=INPUT.len() {
        let chunks: Vec<_> = INPUT.chunks(size).collect();
        assert_eq!(decode(&chunks).unwrap(), EXPECTED);
    }
    assert_eq!(decode(&[b"\xef", b"\xbb\xbf", b"a"]).unwrap(), "\u{feff}a");
    assert_eq!(decode(&[b"text\xff", b"rest"]), Err(DecodeError::Malformed));
    assert_eq!(decode(&[b"text\xf0\x9f"]), Err(DecodeError::Malformed));
    assert_eq!(decode(&[]).unwrap(), "");
    println!("Chunked UTF-8 matched the complete text and strict decoding rejected invalid input");
}
```

Run `cargo run`. The old path inserts replacement characters when the physical chunks split a code point. The incremental path returns the exact text for all chunk sizes from one byte through the full record. It preserves a split BOM under this example's policy, rejects a malformed byte, and rejects a truncated character when the final call is made.
