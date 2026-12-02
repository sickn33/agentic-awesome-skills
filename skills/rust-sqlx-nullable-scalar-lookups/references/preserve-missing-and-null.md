# Preserve missing rows and null values in a SQLx scalar lookup

An existing schedule with SQL `NULL` inherits the policy. An absent schedule has no policy. A stored zero is an explicit override. This local fixture uses Rust 1.99.1, SQLx 0.9.1, Tokio 1.54.1, and bundled SQLite 3.54.1 on Windows.

## Create a scratch crate

Save the following manifest as `Cargo.toml`.

```toml
[package]
name = "sqlx-nullable-lookup-example"
version = "0.1.0"
edition = "2021"

[dependencies]
sqlx = { version = "=0.9.1", default-features = false, features = ["runtime-tokio", "sqlite"] }
tokio = { version = "=1.54.1", features = ["rt"] }
```

Save the Rust block as `src/main.rs`.

```rust
use sqlx::{Connection, Sqlite, SqliteConnection};

#[derive(Debug, PartialEq, Eq)]
enum Override {
    Missing,
    Inherit,
    Minutes(i64),
}

async fn lookup(db: &mut SqliteConnection, id: i64) -> sqlx::Result<Override> {
    let database_value = sqlx::query_scalar::<Sqlite, Option<i64>>(
        "SELECT override_minutes FROM schedule WHERE id = ?1",
    )
    .bind(id)
    .fetch_optional(db)
    .await?;
    Ok(match database_value {
        None => Override::Missing,
        Some(None) => Override::Inherit,
        Some(Some(minutes)) => Override::Minutes(minutes),
    })
}

async fn verify() -> sqlx::Result<()> {
    let mut db = SqliteConnection::connect("sqlite::memory:").await?;
    let sqlite_version: String = sqlx::query_scalar("SELECT sqlite_version()")
        .fetch_one(&mut db)
        .await?;
    println!("SQLite {sqlite_version}");

    sqlx::query("CREATE TABLE schedule (id INTEGER PRIMARY KEY, override_minutes INTEGER)")
        .execute(&mut db)
        .await?;
    sqlx::query("INSERT INTO schedule (id, override_minutes) VALUES (1, NULL), (2, 0), (3, 30)")
        .execute(&mut db)
        .await?;

    let missing = lookup(&mut db, 99).await?;
    let inherit = lookup(&mut db, 1).await?;
    let zero = lookup(&mut db, 2).await?;
    let configured = lookup(&mut db, 3).await?;
    println!("missing={missing:?} null={inherit:?} zero={zero:?} configured={configured:?}");

    assert_eq!(missing, Override::Missing);
    assert_eq!(zero, Override::Minutes(0));
    assert_eq!(configured, Override::Minutes(30));
    assert_eq!(inherit, Override::Inherit);
    Ok(())
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    runtime.block_on(verify())?;
    Ok(())
}
```

## Reproduce the failure

In a scratch copy, replace the match at the end of `lookup` with this flattened version.

```diff
-    Ok(match database_value {
-        None => Override::Missing,
-        Some(None) => Override::Inherit,
-        Some(Some(minutes)) => Override::Minutes(minutes),
-    })
+    Ok(match database_value.flatten() {
+        None => Override::Missing,
+        Some(minutes) => Override::Minutes(minutes),
+    })
```

Run both commands from the scratch crate.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The offline commands require the pinned crates and their dependencies in Cargo's cache. On a fresh machine, populate the cache from the configured registry first.

The flattened implementation reported `missing=Missing null=Missing zero=Minutes(0) configured=Minutes(30)`. The assertion on the present null row failed with observed `Missing` and expected `Inherit`. The missing, zero, and nonzero cases reached their expected outcomes first.

## Verify the fix

Restore the three-way match from the complete `src/main.rs` block and run `cargo run --locked --offline` again. The same assertions passed with the following output.

```text
SQLite 3.54.1
missing=Missing null=Inherit zero=Minutes(0) configured=Minutes(30)
```

The example exercises a bound primary-key lookup against an in-memory database. It leaves join behavior, non-SQLite drivers, and compile-time macro inference outside the test.
