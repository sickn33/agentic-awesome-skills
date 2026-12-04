# Reuse a validated JSON body

The fixture runs a reqwest client against a loopback HTTP endpoint. It asks for the same resource five times. The synthetic server asserts the incoming `If-None-Match` values before returning two successful JSON versions, two bodyless validations, and one invalid replacement. Tested on Windows with Rust 1.99.1, reqwest 0.13.5, Serde 1.0.229, and Tokio 1.54.1.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "reqwest-etag-revalidation-example"
version = "0.1.0"
edition = "2021"

[dependencies]
reqwest = { version = "=0.13.5", default-features = false, features = ["json"] }
serde = { version = "=1.0.229", features = ["derive"] }
tokio = { version = "=1.54.1", features = ["io-util", "net", "rt", "time"] }
```

Save the Rust source as `src/main.rs`.

```rust
use reqwest::header::{HeaderValue, ETAG, IF_NONE_MATCH};
use reqwest::Client;
use serde::Deserialize;
use std::error::Error;
use std::io;
use std::net::Ipv4Addr;
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;

type Result<T> = std::result::Result<T, Box<dyn Error + Send + Sync>>;

#[derive(Deserialize)]
struct Payload {
    count: u32,
}

struct Entry {
    etag: Option<HeaderValue>,
    payload: Payload,
}

async fn refresh<'a>(
    client: &Client,
    url: &str,
    stored: &'a mut Option<Entry>,
) -> Result<&'a Payload> {
    let mut request = client.get(url);
    if let Some(tag) = stored.as_ref().and_then(|entry| entry.etag.as_ref()) {
        request = request.header(IF_NONE_MATCH, tag.clone());
    }
    let response = request.send().await?;
    if response.status() == reqwest::StatusCode::NOT_MODIFIED {
        return stored
            .as_ref()
            .filter(|entry| entry.etag.is_some())
            .map(|entry| &entry.payload)
            .ok_or_else(|| "304 without a matching local entry".into());
    }
    let response = response.error_for_status()?;
    if response.status() != reqwest::StatusCode::OK {
        return Err(format!("unexpected status {}", response.status()).into());
    }
    let etag = response.headers().get(ETAG).cloned();
    let payload = response.json().await?;
    Ok(&stored.insert(Entry { etag, payload }).payload)
}

async fn respond(listener: TcpListener) -> io::Result<()> {
    let v1 = r#""catalog-v1""#;
    let v2 = r#""catalog-v2""#;
    let cases = [
        (None, "200 OK", v1, Some(r#"{"count":7}"#)),
        (Some(v1), "304 Not Modified", v1, None),
        (Some(v1), "200 OK", v2, Some(r#"{"count":"invalid"}"#)),
        (Some(v1), "200 OK", v2, Some(r#"{"count":9}"#)),
        (Some(v2), "304 Not Modified", v2, None),
    ];

    for (expected_validator, status, tag, body) in cases {
        let (mut socket, _) = listener.accept().await?;
        let mut validator = None;
        {
            let mut lines = BufReader::new(&mut socket).lines();
            let request_line = lines.next_line().await?.unwrap_or_default();
            assert!(request_line.starts_with("GET /catalog "));
            while let Some(line) = lines.next_line().await? {
                if line.is_empty() {
                    break;
                }
                if let Some((key, value)) = line.split_once(':') {
                    if key.eq_ignore_ascii_case("If-None-Match") {
                        assert!(validator.replace(value.trim().to_owned()).is_none());
                    }
                }
            }
        }
        assert_eq!(validator.as_deref(), expected_validator);

        let mut message = format!("HTTP/1.1 {status}\r\nETag: {tag}\r\nConnection: close\r\n");
        if let Some(body) = body {
            message.push_str(&format!(
                "Content-Type: application/json\r\nContent-Length: {}\r\n\r\n{body}",
                body.len()
            ));
        } else {
            message.push_str("\r\n");
        }
        socket.write_all(message.as_bytes()).await?;
        socket.shutdown().await?;
    }
    Ok(())
}

async fn verify() -> Result<()> {
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).await?;
    let url = format!("http://{}/catalog", listener.local_addr()?);
    let server = tokio::spawn(respond(listener));
    let client = Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(3))
        .build()?;
    let mut stored = None;

    assert_eq!(refresh(&client, &url, &mut stored).await?.count, 7);
    let validation = refresh(&client, &url, &mut stored).await;
    let validation_decode_error = validation.as_ref().is_err_and(|error| {
        error
            .downcast_ref::<reqwest::Error>()
            .is_some_and(reqwest::Error::is_decode)
    });
    println!("validation_decode_error={validation_decode_error}");
    let reused_v1 = validation?.count;
    assert_eq!(reused_v1, 7);

    let rejected = refresh(&client, &url, &mut stored).await;
    assert!(rejected.is_err_and(|error| {
        error
            .downcast_ref::<reqwest::Error>()
            .is_some_and(reqwest::Error::is_decode)
    }));
    assert_eq!(stored.as_ref().unwrap().payload.count, 7);

    let replaced = refresh(&client, &url, &mut stored).await?.count;
    let reused_v2 = refresh(&client, &url, &mut stored).await?.count;
    assert_eq!((replaced, reused_v2), (9, 9));
    server.await??;
    println!("reused_v1={reused_v1} replaced={replaced} reused_v2={reused_v2}");
    Ok(())
}

fn main() -> Result<()> {
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    runtime.block_on(async { tokio::time::timeout(Duration::from_secs(10), verify()).await? })
}
```

## Reproduce the 304 decode failure

In a scratch copy, replace the response handling in `refresh` with this single status check.

```diff
-    let response = request.send().await?;
-    if response.status() == reqwest::StatusCode::NOT_MODIFIED {
-        return stored
-            .as_ref()
-            .filter(|entry| entry.etag.is_some())
-            .map(|entry| &entry.payload)
-            .ok_or_else(|| "304 without a matching local entry".into());
-    }
-    let response = response.error_for_status()?;
-    if response.status() != reqwest::StatusCode::OK {
-        return Err(format!("unexpected status {}", response.status()).into());
-    }
+    let response = request.send().await?.error_for_status()?;
```

Run the commands in the scratch crate.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The pinned dependencies must be available in Cargo's cache. Populate it from the configured registry first if needed.

The first request filled the entry. The next request carried the original ETag and received a bodyless 304. The decode branch returned a reqwest decode error. The program printed `validation_decode_error=true` and exited with code 1.

## Verify reuse and replacement

Restore the complete Rust block and rerun `cargo run --locked --offline`.

```text
validation_decode_error=false
reused_v1=7 replaced=9 reused_v2=9
```

The invalid replacement was rejected and the next request still sent the first validator. The valid replacement stored its body and validator together. The final request sent the second validator and reused the updated body.

This sample tests one in-memory entry and one resource over loopback. It does not implement full HTTP caching, test 304 metadata updates, or verify behavior for missing entries and concurrently updated state.
