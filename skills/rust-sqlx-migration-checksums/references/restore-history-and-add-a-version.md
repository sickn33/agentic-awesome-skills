# Restore migration history and add a version

Migration 1 creates a SQLite table. The negative case changes only a comment at the top of the applied file. SQLx rejects the changed migration checksum. The corrected source keeps migration 1 exact and adds migration 2 for the schema change.

Create a scratch directory with a `src` subdirectory. Save the blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "sqlx-migration-checksum-example"
version = "0.1.0"
edition = "2021"

[dependencies]
sqlx = { version = "=0.9.1", default-features = false, features = ["runtime-tokio", "sqlite", "migrate"] }
tempfile = "=3.27.0"
tokio = { version = "=1.54.1", features = ["rt", "time"] }
```

```rust
use sqlx::{
    migrate::{MigrateError, Migrator},
    Connection, SqliteConnection,
};
use std::{error::Error, fs, io, path::Path};
use tokio::runtime::Builder;

const INITIAL: &str = "CREATE TABLE tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL);\n";
const REWRITTEN: &str = "-- same schema, changed source text\n\
                         CREATE TABLE tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL);\n";
const FORWARD: &str = "ALTER TABLE tasks ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;\n";

fn migration_dir(root: &Path, name: &str, initial: &str, forward: bool) -> io::Result<()> {
    let dir = root.join(name);
    fs::create_dir(&dir)?;
    fs::write(dir.join("1_create_tasks.sql"), initial)?;
    if forward {
        fs::write(dir.join("2_add_priority.sql"), FORWARD)?;
    }
    Ok(())
}

async fn versions(db: &mut SqliteConnection) -> sqlx::Result<Vec<i64>> {
    sqlx::query_scalar("SELECT version FROM _sqlx_migrations ORDER BY version")
        .fetch_all(db)
        .await
}

async fn verify() -> Result<(), Box<dyn Error>> {
    let scratch = tempfile::tempdir_in(".")?;
    migration_dir(scratch.path(), "original", INITIAL, false)?;
    migration_dir(scratch.path(), "edited", REWRITTEN, false)?;
    migration_dir(scratch.path(), "forward", INITIAL, true)?;

    let original = Migrator::new(scratch.path().join("original")).await?;
    let edited = Migrator::new(scratch.path().join("edited")).await?;
    let forward = Migrator::new(scratch.path().join("forward")).await?;

    let mut upgraded = SqliteConnection::connect("sqlite::memory:").await?;
    original.run(&mut upgraded).await?;
    sqlx::query("INSERT INTO tasks (id, title) VALUES (1, 'keep this')")
        .execute(&mut upgraded)
        .await?;
    assert_eq!(versions(&mut upgraded).await?, [1]);

    let failure = edited.run(&mut upgraded).await.unwrap_err();
    assert!(matches!(failure, MigrateError::VersionMismatch(1)));
    assert_eq!(versions(&mut upgraded).await?, [1]);

    forward.run(&mut upgraded).await?;
    forward.run(&mut upgraded).await?;
    let upgraded_versions = versions(&mut upgraded).await?;
    assert_eq!(upgraded_versions, [1, 2]);

    let row: (String, i64) = sqlx::query_as("SELECT title, priority FROM tasks WHERE id = 1")
        .fetch_one(&mut upgraded)
        .await?;
    assert_eq!(row, ("keep this".to_owned(), 0));

    let mut fresh = SqliteConnection::connect("sqlite::memory:").await?;
    forward.run(&mut fresh).await?;
    assert_eq!(versions(&mut fresh).await?, [1, 2]);
    let fresh_rows: Vec<(String, i64)> = sqlx::query_as("SELECT title, priority FROM tasks")
        .fetch_all(&mut fresh)
        .await?;
    assert!(fresh_rows.is_empty());

    println!("mismatch=1 upgraded_versions={upgraded_versions:?} old_row_preserved=true");
    Ok(())
}

fn main() -> Result<(), Box<dyn Error>> {
    Builder::new_current_thread()
        .enable_time()
        .build()?
        .block_on(verify())
}
```

Run these commands from the scratch directory. On a cold cache, `cargo fetch` populates the local registry and writes the lockfile.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

The running fixture checks `VersionMismatch(1)` and verifies that only version 1 remains applied after the mismatch. The forward migration preserves the existing title and adds a priority value of zero. Re-running the migration set leaves exactly versions `[1, 2]`. A separate fresh database reaches the same version set and has the new schema.
