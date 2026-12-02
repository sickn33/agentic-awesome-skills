# Verify that all writes use the transaction connection

A two-connection pool lets a helper insert an order on a different connection while a deferred transaction is open and has yet to touch the database. When a later line item violates the quantity constraint, rolling back that transaction leaves the separately committed order behind.

In a fresh scratch directory, save the two blocks to `Cargo.toml` and `src/main.rs`. With the listed dependencies in the local Cargo cache, run `cargo generate-lockfile --offline` once and then `cargo run --offline --locked`. If needed, populate the cache with `cargo fetch` from the project's trusted registry. Runtime inputs are synthetic and local.

```toml
[package]
name = "sqlx-sqlite-transaction-check"
version = "0.1.0"
edition = "2024"

[dependencies]
sqlx = { version = "=0.9.1", default-features = false, features = ["runtime-tokio", "sqlite"] }
tempfile = "=3.27.0"
tokio = { version = "=1.54.1", features = ["macros", "rt"] }
```

```rust
use sqlx::SqlitePool;
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use std::time::Duration;

#[derive(Clone, Copy)]
enum OrderExecutor {
    Pool,
    Transaction,
}

async fn place_order(
    pool: &SqlitePool,
    order_id: i64,
    quantity: i64,
    order_executor: OrderExecutor,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    let insert_order = sqlx::query("INSERT INTO orders (id) VALUES (?1)").bind(order_id);
    match order_executor {
        OrderExecutor::Pool => insert_order.execute(pool).await?,
        OrderExecutor::Transaction => insert_order.execute(&mut *tx).await?,
    };

    let insert_line = sqlx::query("INSERT INTO order_lines (order_id, quantity) VALUES (?1, ?2)")
        .bind(order_id)
        .bind(quantity)
        .execute(&mut *tx)
        .await;

    if let Err(error) = insert_line {
        tx.rollback().await?;
        return Err(error);
    }
    tx.commit().await
}

async fn counts(pool: &SqlitePool, order_id: i64) -> Result<(i64, i64), sqlx::Error> {
    sqlx::query_as(
        "SELECT (SELECT COUNT(*) FROM orders WHERE id = ?1),
                (SELECT COUNT(*) FROM order_lines WHERE order_id = ?1)",
    )
    .bind(order_id)
    .fetch_one(pool)
    .await
}

async fn verify(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    sqlx::raw_sql(
        "CREATE TABLE orders (id INTEGER PRIMARY KEY);
         CREATE TABLE order_lines (
             order_id INTEGER NOT NULL REFERENCES orders(id),
             quantity INTEGER NOT NULL CHECK (quantity > 0)
         );",
    )
    .execute(pool)
    .await?;

    for (id, executor, expected) in [
        (1, OrderExecutor::Pool, (1, 0)),
        (2, OrderExecutor::Transaction, (0, 0)),
    ] {
        let error = place_order(pool, id, 0, executor)
            .await
            .expect_err("a zero quantity must fail");
        let database_error = error.as_database_error().expect("expected a database error");
        let code = database_error.code();
        assert_eq!(code.as_deref(), Some("275")); // SQLITE_CONSTRAINT_CHECK
        let persisted = counts(pool, id).await?;
        assert_eq!(persisted, expected);
        println!("order_id={id} sqlite_error=275 order_and_line_counts={persisted:?}");
    }

    place_order(pool, 3, 2, OrderExecutor::Transaction).await?;
    let persisted = counts(pool, 3).await?;
    assert_eq!(persisted, (1, 1));
    println!("order_id=3 order_and_line_counts={persisted:?}");
    Ok(())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let directory = tempfile::tempdir()?;
    let options = SqliteConnectOptions::new()
        .filename(directory.path().join("orders.sqlite"))
        .create_if_missing(true)
        .foreign_keys(true);
    let pool = SqlitePoolOptions::new()
        .max_connections(2)
        .acquire_timeout(Duration::from_secs(10))
        .connect_with(options)
        .await?;

    let sqlite_version: String = sqlx::query_scalar("SELECT sqlite_version()")
        .fetch_one(&pool)
        .await?;
    println!("sqlite_version={sqlite_version}");
    let result = verify(&pool).await;
    pool.close().await;
    result?;
    Ok(())
}
```

Both zero-quantity cases must raise SQLite extended result code `275`. The pooled write leaves one order and zero lines. Running both writes through the same transaction leaves zero orders and zero lines on failure. The positive case persists one order and one line after commit.
