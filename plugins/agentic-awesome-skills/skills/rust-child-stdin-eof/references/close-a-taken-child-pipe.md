# Close a taken child pipe

Use an empty scratch directory. The program runs itself in a worker mode that acknowledges startup, reads stdin to EOF, and reports how much it read. The parent checks process status while the taken writer remains open, then closes it and waits for the result.

Save as `main.rs`.

```rust
use std::{
    io::{self, Read, Write},
    process::{Child, Command, Stdio},
};

const READY: &[u8] = b"ready\n";

fn spawn_worker() -> io::Result<Child> {
    Command::new(std::env::current_exe()?)
        .arg("--fixture-worker")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
}

fn worker() -> io::Result<()> {
    let mut output = io::stdout().lock();
    output.write_all(READY)?;
    output.flush()?;

    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    writeln!(output, "received {}", input.len())?;
    io::stderr().write_all(b"complete\n")
}

fn check_taken_writer() -> io::Result<()> {
    let mut child = spawn_worker()?;
    let mut writer = child.stdin.take().unwrap();

    let mut ready = [0; READY.len()];
    child.stdout.as_mut().unwrap().read_exact(&mut ready)?;
    assert_eq!(ready.as_slice(), READY);

    writer.write_all(b"abc")?;
    writer.flush()?;
    let status_while_open = child.try_wait()?;

    drop(writer);
    let output = child.wait_with_output()?;
    assert!(output.status.success());
    assert_eq!(output.stdout, b"received 3\n");
    assert_eq!(output.stderr, b"complete\n");
    assert!(status_while_open.is_none());
    Ok(())
}

fn check_writer_owned_by_child() -> io::Result<()> {
    let child = spawn_worker()?;
    assert!(child.stdin.is_some());
    let output = child.wait_with_output()?;
    assert!(output.status.success());
    assert_eq!(output.stdout, b"ready\nreceived 0\n");
    assert_eq!(output.stderr, b"complete\n");
    Ok(())
}

fn main() -> io::Result<()> {
    if std::env::args_os()
        .nth(1)
        .is_some_and(|arg| arg == "--fixture-worker")
    {
        return worker();
    }

    check_taken_writer()?;
    check_writer_owned_by_child()?;
    println!("Both input owners closed their pipe and the worker exited successfully");
    Ok(())
}
```

Run from Windows PowerShell.

```powershell
rustc --edition 2021 main.rs -o child-stdin-example.exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
.\child-stdin-example.exe
```

The first run observes that the process is still active after receiving the startup acknowledgement while the writer is open. After the parent drops the writer, the worker exits successfully and reports three bytes. The status assertion is placed after the wait so the example reaps its child even if the observed status differs.

The second run leaves the writer in `Child`. Calling `wait_with_output` closes stdin and captures the worker's zero-byte result. Keep the nonblocking status check in the first case when experimenting. Waiting while the extracted handle is live would leave this worker blocked on EOF.
