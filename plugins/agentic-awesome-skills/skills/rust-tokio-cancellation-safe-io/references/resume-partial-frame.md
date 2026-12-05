# Resume a partial frame after cancellation

Save the blocks as `Cargo.toml` and `src/main.rs` in a new scratch directory. With Tokio and its dependencies cached, run `cargo generate-lockfile --offline` and `cargo run --locked --offline`. If the cache is empty, `cargo fetch` from the project's trusted registry can populate it before the offline check.

The writer sends two bytes, `AB`. The I/O branch is polled first and waits for more. A ready cancellation branch then ends the attempt. After writing the suffix and the next frame, a fresh `read_exact` starts at `C`. The stateful reader holds on to `AB` and its offset across the same cancellation.

```toml
[package]
name = "tokio-frame-cancellation-check"
version = "0.1.0"
edition = "2024"

[dependencies]
tokio = { version = "=1.54.1", features = ["io-util", "macros", "rt"] }
```

```rust
use std::future::ready;
use std::io;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWriteExt, duplex};

const FRAME_LEN: usize = 4;

#[derive(Default)]
struct FrameReader {
    bytes: [u8; FRAME_LEN],
    filled: usize,
}

impl FrameReader {
    async fn next_frame(
        &mut self,
        reader: &mut (impl AsyncRead + Unpin),
    ) -> io::Result<Option<[u8; FRAME_LEN]>> {
        while self.filled < FRAME_LEN {
            let read = reader.read(&mut self.bytes[self.filled..]).await?;
            if read == 0 {
                if self.filled == 0 {
                    return Ok(None);
                }
                return Err(io::Error::from(io::ErrorKind::UnexpectedEof));
            }
            self.filled += read;
        }
        self.filled = 0;
        Ok(Some(self.bytes))
    }
}

async fn restart_exact_read() -> io::Result<[u8; FRAME_LEN]> {
    let (mut writer, mut reader) = duplex(32);
    writer.write_all(b"AB").await?;
    let mut first_attempt = [0; FRAME_LEN];
    tokio::select! {
        biased;
        result = reader.read_exact(&mut first_attempt) => {
            panic!("read finished before cancellation: {result:?}");
        }
        _ = ready(()) => {}
    }

    writer.write_all(b"CDEFGH").await?;
    let mut restarted = [0; FRAME_LEN];
    reader.read_exact(&mut restarted).await?;
    Ok(restarted)
}

async fn verify_resumed_frames() -> io::Result<()> {
    let (mut writer, mut reader) = duplex(32);
    let mut frames = FrameReader::default();
    writer.write_all(b"AB").await?;
    tokio::select! {
        biased;
        result = frames.next_frame(&mut reader) => {
            panic!("frame finished before cancellation: {result:?}");
        }
        _ = ready(()) => {}
    }
    assert_eq!(frames.filled, 2);
    assert_eq!(&frames.bytes[..frames.filled], b"AB");

    writer.write_all(b"CDEFGH").await?;
    writer.shutdown().await?;
    assert_eq!(frames.next_frame(&mut reader).await?, Some(*b"ABCD"));
    assert_eq!(frames.next_frame(&mut reader).await?, Some(*b"EFGH"));
    assert_eq!(frames.next_frame(&mut reader).await?, None);
    Ok(())
}

async fn verify_truncated_frame() -> io::Result<()> {
    let (mut writer, mut reader) = duplex(32);
    writer.write_all(b"AB").await?;
    writer.shutdown().await?;
    let error = FrameReader::default()
        .next_frame(&mut reader)
        .await
        .expect_err("partial frame should fail at EOF");
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    Ok(())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> io::Result<()> {
    let restarted = restart_exact_read().await?;
    assert_eq!(restarted, *b"CDEF");
    verify_resumed_frames().await?;
    verify_truncated_frame().await?;
    println!("restarted={restarted:?}; resumed=ABCD,EFGH; clean_eof=true; truncated=UnexpectedEof");
    Ok(())
}
```

The first expected frame is `ABCD`. The baseline returns `CDEF`. The stateful reader verifies both expected frames byte for byte, clean EOF after a complete frame, and `UnexpectedEof` after an incomplete one. The fixture controls poll order and uses no delays or sockets.
