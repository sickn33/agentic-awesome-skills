# Test a Rust file lock with another process

Run in a fresh scratch directory on a local filesystem. The program starts itself in probe mode and independently opens the fixture file for each check. It uses a nonblocking lock probe so normal contention returns a result. The program requires a new `fixture.lock` path.

Save as `main.rs`.

```rust
use std::{
    error::Error,
    fs::{File, TryLockError},
    io,
    path::Path,
    process::{Command, ExitCode},
};

fn open_lock(path: &Path) -> io::Result<File> {
    File::options().read(true).write(true).open(path)
}

fn lock_and_drop(path: &Path) -> io::Result<()> {
    open_lock(path)?.lock()?;
    Ok(())
}

#[derive(Debug, PartialEq, Eq)]
enum Probe {
    Acquired,
    Busy,
}

fn local_probe(path: &Path) -> io::Result<Probe> {
    let file = open_lock(path)?;
    match file.try_lock() {
        Ok(()) => {
            file.unlock()?;
            Ok(Probe::Acquired)
        }
        Err(TryLockError::WouldBlock) => Ok(Probe::Busy),
        Err(TryLockError::Error(error)) => Err(error),
    }
}

fn child_probe(path: &Path) -> Result<Probe, Box<dyn Error>> {
    let output = Command::new(std::env::current_exe()?)
        .arg("--probe")
        .arg(path)
        .output()?;
    match output.status.code() {
        Some(0) => Ok(Probe::Acquired),
        Some(2) => Ok(Probe::Busy),
        _ => Err(format!(
            "child probe failed: {}",
            String::from_utf8_lossy(&output.stderr)
        )
        .into()),
    }
}

fn acquire(path: &Path) -> io::Result<File> {
    let file = open_lock(path)?;
    file.lock()?;
    Ok(file)
}

fn main() -> Result<ExitCode, Box<dyn Error>> {
    let mut args = std::env::args_os().skip(1);
    if args.next().is_some_and(|arg| arg == "--probe") {
        let path = args.next().unwrap();
        return Ok(match local_probe(Path::new(&path))? {
            Probe::Acquired => ExitCode::SUCCESS,
            Probe::Busy => ExitCode::from(2),
        });
    }

    let path = Path::new("fixture.lock");
    drop(File::options().write(true).create_new(true).open(path)?);
    lock_and_drop(path)?;
    assert_eq!(child_probe(path)?, Probe::Acquired);

    let owner = acquire(path)?;
    assert_eq!(child_probe(path)?, Probe::Busy);
    owner.unlock()?;
    assert_eq!(child_probe(path)?, Probe::Acquired);
    drop(owner);

    let owner = acquire(path)?;
    assert_eq!(child_probe(path)?, Probe::Busy);
    drop(owner);
    assert_eq!(child_probe(path)?, Probe::Acquired);
    println!("The contender was blocked only while the owning handle held the lock");
    Ok(ExitCode::SUCCESS)
}
```

Run from Windows PowerShell.

```powershell
rustc --edition 2021 main.rs -o file-lock-example.exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
.\file-lock-example.exe
```

The helper that returns without its file leaves the child free to acquire the lock. When the parent keeps the handle, the child reports contention. Explicit unlock permits acquisition even while the handle remains open, and dropping the sole locked handle also lets the child acquire it.
