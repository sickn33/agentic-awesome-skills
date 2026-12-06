# Report deferred write failures

A six-byte report fits in a 32-byte `BufWriter`. The fixture makes the inner write fail. Leaving scope returns success to the caller because `write_all` reached only the buffer and drop cannot return the deferred error.

The corrected path calls `flush`, observes `BrokenPipe`, and uses `into_parts` to verify all six bytes remain buffered. A separate sink accepts all bytes but fails on its own flush. The fixture checks that `into_inner` drained the outer buffer and then surfaces `PermissionDenied` through an explicit inner flush.

Create a scratch directory with a `src` subdirectory. Save these blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "bufwriter-finalization-example"
version = "0.1.0"
edition = "2021"
```

```rust
use std::{
    cell::RefCell,
    io::{self, BufWriter, Write},
    rc::Rc,
};

const REPORT: &[u8] = b"report";

#[derive(Default)]
struct State {
    writes: usize,
    flushes: usize,
    bytes: Vec<u8>,
    fail_write: bool,
    fail_flush: bool,
}

#[derive(Clone)]
struct Probe(Rc<RefCell<State>>);

impl Write for Probe {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        let mut state = self.0.borrow_mut();
        state.writes += 1;
        if state.fail_write {
            return Err(io::ErrorKind::BrokenPipe.into());
        }
        state.bytes.extend_from_slice(bytes);
        Ok(bytes.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        let mut state = self.0.borrow_mut();
        state.flushes += 1;
        if state.fail_flush {
            return Err(io::ErrorKind::PermissionDenied.into());
        }
        Ok(())
    }
}

fn write_and_drop(probe: Probe) -> io::Result<()> {
    let mut buffered = BufWriter::with_capacity(32, probe);
    buffered.write_all(REPORT)
}

fn buffered_report(state: &Rc<RefCell<State>>) -> io::Result<BufWriter<Probe>> {
    let mut buffered = BufWriter::with_capacity(32, Probe(state.clone()));
    buffered.write_all(REPORT)?;
    Ok(buffered)
}

fn main() -> io::Result<()> {
    let broken = Rc::new(RefCell::new(State {
        fail_write: true,
        ..State::default()
    }));
    assert!(write_and_drop(Probe(broken.clone())).is_ok());
    assert!(broken.borrow().bytes.is_empty());
    assert_eq!(broken.borrow().writes, 1);

    let mut buffered = buffered_report(&broken)?;
    assert_eq!(
        buffered.flush().unwrap_err().kind(),
        io::ErrorKind::BrokenPipe
    );
    let (_, pending) = buffered.into_parts();
    assert_eq!(pending.unwrap(), REPORT);

    let flush_fails = Rc::new(RefCell::new(State {
        fail_flush: true,
        ..State::default()
    }));
    let mut drained = buffered_report(&flush_fails)?.into_inner()?;
    assert_eq!(flush_fails.borrow().bytes, REPORT);
    assert_eq!(flush_fails.borrow().flushes, 0);
    assert_eq!(
        drained.flush().unwrap_err().kind(),
        io::ErrorKind::PermissionDenied
    );

    let healthy = Rc::new(RefCell::new(State::default()));
    buffered_report(&healthy)?.flush()?;
    assert_eq!(healthy.borrow().bytes, REPORT);
    assert_eq!(healthy.borrow().flushes, 1);

    println!("drop lost data, explicit flush returned errors, healthy flush completed");
    Ok(())
}
```

Run these commands from the scratch directory.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

The program asserts both failure kinds, the exact remaining bytes, and a successful flush that reaches the inner writer.
