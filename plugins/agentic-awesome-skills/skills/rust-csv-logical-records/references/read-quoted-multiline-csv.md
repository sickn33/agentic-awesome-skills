# Read quoted multiline CSV

The first data record contains `alpha` and `beta` separated by an embedded CRLF inside one quoted field. The second contains doubled quotes and a comma. A line splitter returns two apparent rows but loses the first field's continuation and leaves quote escapes in place.

The csv reader receives the original bytes and verifies both decoded records. An appended third data row has only one field. The error identifies CSV record index 3, counting the header at index 0. With this input and csv 1.4.0, its stored parser position is the LF in the preceding record terminator. The next byte starts the malformed row on physical line 5.

Create a scratch directory with a `src` subdirectory. Save both blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "csv-logical-records-example"
version = "0.1.0"
edition = "2021"

[dependencies]
csv = "=1.4.0"
```

```rust
const VALID: &str = "id,note\r\n1,\"alpha\r\nbeta\"\r\n2,\"said \"\"hi\"\", today\"\r\n";
const EXPECTED: &[(&str, &str)] = &[("1", "alpha\r\nbeta"), ("2", "said \"hi\", today")];

fn split_lines(file: &str) -> Vec<(&str, &str)> {
    file.lines()
        .skip(1)
        .filter_map(|line| line.split_once(','))
        .collect()
}

fn main() -> csv::Result<()> {
    let naive = split_lines(VALID);
    assert_eq!(naive.len(), 2);
    assert_eq!(naive[0], ("1", "\"alpha"));
    assert_ne!(naive.as_slice(), EXPECTED);

    let invalid = format!("{VALID}3\r\n");
    let mut reader = csv::ReaderBuilder::new().from_reader(invalid.as_bytes());
    assert_eq!(reader.headers()?, &vec!["id", "note"]);

    let mut records = reader.records();
    for &(id, note) in EXPECTED {
        let record = records.next().expect("expected a data record")?;
        assert_eq!(record.get(0), Some(id));
        assert_eq!(record.get(1), Some(note));
    }

    let error = records
        .next()
        .expect("expected a short record")
        .unwrap_err();
    let csv::ErrorKind::UnequalLengths {
        pos: Some(pos),
        expected_len,
        len,
    } = error.kind()
    else {
        panic!("expected a positioned field-count error: {error}");
    };
    assert_eq!((*expected_len, *len), (2, 1));
    assert_eq!((pos.byte(), pos.line(), pos.record()), (49, 4, 3));
    let raw_offset = pos.byte() as usize;
    assert_eq!(&invalid.as_bytes()[raw_offset - 1..=raw_offset], b"\r\n");
    assert_eq!(&invalid.as_bytes()[raw_offset + 1..], b"3\r\n");
    assert!(records.next().is_none());
    println!(
        "decoded_records=2 short_record_parser_byte={} parser_line={} record={}",
        pos.byte(),
        pos.line(),
        pos.record()
    );
    Ok(())
}
```

Run these commands from the scratch directory. Omit `--offline` if the pinned dependencies need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

A successful run verifies both rows and the field-count error. The fixture checks the raw parser position of byte 49, line 4, and record index 3 against the original bytes. A UI that reports the first byte of the malformed payload would point to byte 50 on physical line 5 for this input.
