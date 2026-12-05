# Read one bounded Rust record

Use an empty scratch directory. The record format in this fixture permits a final record without LF and counts a carriage return as payload. Its reader is abandoned if it encounters an oversized record. Returned bytes are valid only after a successful read.

Save as `main.rs`.

```rust
use std::io::{self, BufRead, Cursor, ErrorKind, Read};

fn check_after_read(
    reader: &mut impl BufRead,
    output: &mut Vec<u8>,
    maximum: usize,
) -> io::Result<()> {
    output.clear();
    let count = reader.read_until(b'\n', output)?;
    if count > maximum {
        return Err(io::Error::new(ErrorKind::InvalidData, "record too large"));
    }
    Ok(())
}

fn read_record(
    reader: &mut impl BufRead,
    output: &mut Vec<u8>,
    maximum: usize,
) -> io::Result<bool> {
    output.clear();
    let budget = maximum
        .checked_add(1)
        .and_then(|bytes| u64::try_from(bytes).ok())
        .ok_or_else(|| io::Error::new(ErrorKind::InvalidInput, "record limit is out of range"))?;
    let count = match reader.take(budget).read_until(b'\n', output) {
        Ok(count) => count,
        Err(error) => {
            output.clear();
            return Err(error);
        }
    };

    if output.last() == Some(&b'\n') {
        output.pop();
    }
    if output.len() > maximum {
        output.clear();
        return Err(io::Error::new(ErrorKind::InvalidData, "record too large"));
    }
    Ok(count != 0)
}

#[test]
fn rejects_after_only_one_extra_byte() {
    let data = vec![b'x'; 32 * 1024];
    let mut record = Vec::new();
    let mut legacy = Cursor::new(&data);
    assert_eq!(
        check_after_read(&mut legacy, &mut record, 8)
            .unwrap_err()
            .kind(),
        ErrorKind::InvalidData
    );
    assert_eq!(record.len(), data.len());

    let mut bounded = Cursor::new(&data);
    assert_eq!(
        read_record(&mut bounded, &mut record, 8)
            .unwrap_err()
            .kind(),
        ErrorKind::InvalidData
    );
    assert_eq!(bounded.position(), 9);
    assert!(record.is_empty());
}

#[test]
fn distinguishes_delimited_empty_unterminated_and_eof() {
    let mut reader = Cursor::new(b"abcd\n\nab\r\nlast");
    let mut record = Vec::new();
    for expected in [b"abcd".as_slice(), b"", b"ab\r", b"last"] {
        assert!(read_record(&mut reader, &mut record, 4).unwrap());
        assert_eq!(record, expected);
    }
    assert!(!read_record(&mut reader, &mut record, 4).unwrap());
    assert!(record.is_empty());
}

#[test]
fn rejects_one_extra_payload_byte_and_out_of_range_budget() {
    let mut reader = Cursor::new(b"abcde\nnext\n");
    let mut record = Vec::new();
    assert_eq!(
        read_record(&mut reader, &mut record, 4).unwrap_err().kind(),
        ErrorKind::InvalidData
    );
    assert_eq!(reader.position(), 5);
    assert_eq!(
        read_record(&mut reader, &mut record, usize::MAX)
            .unwrap_err()
            .kind(),
        ErrorKind::InvalidInput
    );
    assert_eq!(reader.position(), 5);
    assert!(record.is_empty());
}
```

Run from Windows PowerShell.

```powershell
rustc --edition 2021 --test main.rs -o record-limit-tests.exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
.\record-limit-tests.exe
```

All three tests should pass. The legacy reader buffers 32,768 bytes before rejecting them. The bounded reader consumes nine bytes and clears its output. The other checks cover an exact-size record, a blank record, a carriage return, a final record without LF, and true EOF. The one-byte overflow check leaves the rest of its record unread.
