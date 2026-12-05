# Wait for termination after a timeout

The fixture executable starts a copy of itself and waits for its `ready` line. The child is blocked on its piped input. The parent keeps that writer open while timing out a wait, giving both variants the same initial child state. Tested on Windows with Rust 1.99.1 and Tokio 1.54.1.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "tokio-child-timeout-example"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "=1.54.1", features = ["io-util", "process", "rt", "time"] }
```

Save this program as `src/main.rs`.

```rust
use std::env;
use std::io::{self, Write};
use std::process::Stdio;
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::time::timeout;

const TEST_LIMIT: Duration = Duration::from_secs(5);

fn helper() -> io::Result<()> {
    println!("ready");
    io::stdout().flush()?;
    let mut message = String::new();
    io::stdin().read_line(&mut message)?;
    if message.trim_end() == "finish" {
        println!("completed");
        io::stdout().flush()?;
    }
    Ok(())
}

async fn verify() -> Result<(), Box<dyn std::error::Error>> {
    let mut child = Command::new(env::current_exe()?)
        .arg("--fixture-child")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    let input = child.stdin.take().expect("piped child input");
    let mut lines = BufReader::new(child.stdout.take().expect("piped child output")).lines();

    let ready = timeout(TEST_LIMIT, lines.next_line()).await??;
    assert_eq!(ready.as_deref(), Some("ready"));
    assert!(timeout(Duration::ZERO, child.wait()).await.is_err());

    let observed_exit = {
        child.start_kill()?;
        let status = timeout(TEST_LIMIT, child.wait()).await??;
        drop(input);
        assert!(!status.success());
        true
    };
    let late = timeout(TEST_LIMIT, lines.next_line()).await??;
    println!("observed_exit={observed_exit} late={late:?}");
    assert_eq!(late, None);
    assert!(observed_exit);
    Ok(())
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    if env::args_os().nth(1).as_deref() == Some("--fixture-child".as_ref()) {
        helper()?;
    } else {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()?;
        runtime.block_on(verify())?;
    }
    Ok(())
}
```

## Reproduce a child outliving its wrapper

In a scratch copy, replace the `observed_exit` block with this alternate path.

```diff
-    let observed_exit = {
-        child.start_kill()?;
-        let status = timeout(TEST_LIMIT, child.wait()).await??;
-        drop(input);
-        assert!(!status.success());
-        true
-    };
+    let observed_exit = {
+        use tokio::io::AsyncWriteExt;
+
+        drop(child);
+        let mut input = input;
+        input.write_all(b"finish\n").await?;
+        input.shutdown().await?;
+        false
+    };
```

Run these commands from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

Offline mode requires the pinned dependencies in Cargo's cache. Populate the cache from the configured registry first if needed.

The drop-only version wrote a test message through the retained pipe and received `observed_exit=false late=Some("completed")`. The late-output assertion failed with exit code 101. The helper naturally exits after that message, and it also exits on EOF.

## Verify explicit cleanup

Restore the full Rust block and rerun `cargo run --locked --offline`. The parent requested termination, observed a non-success exit status, and then read EOF. It printed `observed_exit=true late=None` and exited successfully.

The zero-duration wait is a deterministic way to cancel the wait while the helper is blocked on input. The separate fixture deadline bounds I/O and termination observations. This sample exercises one Windows process without descendant processes or large output.
