# Resume across buffer boundaries

The writer accepts at most three bytes per call. A single vectored write succeeds with `abc`, crossing from the `ab` slice into `cdef`. The frame still has four outstanding bytes.

The corrected loop advances the descriptors by exactly the bytes accepted. The fixture verifies that an interruption preserves progress, the complete output is `abcdefg`, and a stalled write with outstanding data returns `WriteZero`.

Create a scratch directory with a `src` subdirectory. Save these blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "vectored-short-writes-example"
version = "0.1.0"
edition = "2021"
rust-version = "1.81"
```

```rust
use std::io::{self, IoSlice, Write};

#[derive(Default)]
struct ShortWriter {
    written: Vec<u8>,
    calls: usize,
    limit: usize,
    interrupt_on_call: Option<usize>,
}

impl Write for ShortWriter {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        self.write_vectored(&[IoSlice::new(bytes)])
    }

    fn write_vectored(&mut self, buffers: &[IoSlice<'_>]) -> io::Result<usize> {
        self.calls += 1;
        if self.interrupt_on_call == Some(self.calls) {
            return Err(io::ErrorKind::Interrupted.into());
        }

        let mut count = 0;
        for buffer in buffers {
            let take = buffer.len().min(self.limit - count);
            self.written.extend_from_slice(&buffer[..take]);
            count += take;
            if count == self.limit {
                break;
            }
        }
        Ok(count)
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn frame() -> [IoSlice<'static>; 6] {
    [
        IoSlice::new(b""),
        IoSlice::new(b"ab"),
        IoSlice::new(b"cdef"),
        IoSlice::new(b""),
        IoSlice::new(b"g"),
        IoSlice::new(b""),
    ]
}

fn write_frame(writer: &mut impl Write, mut pending: &mut [IoSlice<'_>]) -> io::Result<()> {
    IoSlice::advance_slices(&mut pending, 0);
    while !pending.is_empty() {
        match writer.write_vectored(pending) {
            Ok(0) => return Err(io::ErrorKind::WriteZero.into()),
            Ok(count) => IoSlice::advance_slices(&mut pending, count),
            Err(error) if error.kind() == io::ErrorKind::Interrupted => {}
            Err(error) => return Err(error),
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut once = ShortWriter {
        limit: 3,
        ..ShortWriter::default()
    };
    assert_eq!(once.write_vectored(&frame())?, 3);
    assert_eq!(once.written, b"abc");

    let mut complete = ShortWriter {
        limit: 3,
        interrupt_on_call: Some(2),
        ..ShortWriter::default()
    };
    write_frame(&mut complete, &mut frame())?;
    assert_eq!(complete.written, b"abcdefg");
    assert_eq!(complete.calls, 4);

    let mut stalled = ShortWriter::default();
    write_frame(&mut stalled, &mut [IoSlice::new(b""), IoSlice::new(b"")])?;
    assert_eq!(stalled.calls, 0);
    let failure = write_frame(&mut stalled, &mut frame()).unwrap_err();
    assert_eq!(failure.kind(), io::ErrorKind::WriteZero);
    assert_eq!(stalled.calls, 1);
    assert!(stalled.written.is_empty());

    println!("single=3 complete=7 calls=4 zero_progress=WriteZero");
    Ok(())
}
```

Run these commands from the scratch directory.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

A successful run prints `single=3 complete=7 calls=4 zero_progress=WriteZero`. The four calls in the corrected path include three successful short writes and one interruption after the first write. The assertions also verify that the writer is never called for empty input.
