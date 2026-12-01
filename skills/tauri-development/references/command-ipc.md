# Verify a Tauri Command Contract

This read-only command previews a page size from 1 to 200. The frontend sends `pageSize`, and the Rust command returns a camelCase response or a domain error.

## Invoke the command from the frontend

```ts
import { invoke } from "@tauri-apps/api/core";

type PageSizePreview = { pageSize: number };

export function previewPageSize(pageSize: number): Promise<PageSizePreview> {
  return invoke<PageSizePreview>("preview_page_size", { pageSize });
}
```

In an app, add the command to the existing `tauri::generate_handler!` list. The caller should handle a rejected promise and use the returned error's `code` for a validation message when present.

## Run the Rust IPC test

Create a scratch crate with the following `Cargo.toml`. It needs a Rust toolchain supported by the resolved Tauri release and the native prerequisites for the host.

```toml
[package]
name = "tauri-page-size-example"
version = "0.1.0"
edition = "2021"

[[test]]
name = "command_ipc"
path = "command_ipc.rs"

[dependencies]
serde = { version = "1", features = ["derive"] }
serde_json = "1"
tauri = { version = "2", default-features = false, features = ["test"] }
```

Save this as `command_ipc.rs` in the scratch crate.

```rust
use serde_json::{json, Value};
use tauri::ipc::{CallbackFn, InvokeBody, InvokeResponseBody};
use tauri::test::{get_ipc_response, mock_builder, mock_context, noop_assets, INVOKE_KEY};
use tauri::webview::InvokeRequest;

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct PageSizePreview {
    page_size: u16,
}

#[derive(serde::Serialize)]
struct CommandError {
    code: &'static str,
}

#[tauri::command]
fn preview_page_size(page_size: u16) -> Result<PageSizePreview, CommandError> {
    if !(1..=200).contains(&page_size) {
        return Err(CommandError {
            code: "page_size_out_of_range",
        });
    }
    Ok(PageSizePreview { page_size })
}

fn invoke_preview(body: Value) -> Result<InvokeResponseBody, Value> {
    let app = mock_builder()
        .invoke_handler(tauri::generate_handler![preview_page_size])
        .build(mock_context(noop_assets()))
        .unwrap();
    let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
        .build()
        .unwrap();
    let app_url = if cfg!(target_os = "windows") {
        "http://tauri.localhost"
    } else {
        "tauri://localhost"
    };
    get_ipc_response(
        &webview,
        InvokeRequest {
            cmd: "preview_page_size".into(),
            callback: CallbackFn(0),
            error: CallbackFn(1),
            url: app_url.parse().unwrap(),
            body: InvokeBody::Json(body),
            headers: Default::default(),
            invoke_key: INVOKE_KEY.to_string(),
        },
    )
}

#[test]
fn returns_a_camel_case_response() {
    let response = invoke_preview(json!({ "pageSize": 40 })).unwrap();
    assert_eq!(
        response.deserialize::<Value>().unwrap(),
        json!({ "pageSize": 40 }),
    );
}

#[test]
fn returns_a_structured_validation_error() {
    let error = invoke_preview(json!({ "pageSize": 0 })).unwrap_err();
    assert_eq!(error, json!({ "code": "page_size_out_of_range" }));
}

#[test]
fn rejects_a_mismatched_argument_key() {
    let error = invoke_preview(json!({ "page_size": 40 })).unwrap_err();
    assert!(error
        .as_str()
        .is_some_and(|message| message.contains("pageSize")));
}
```

From the scratch crate, run `cargo test`. Expect the three cases to pass. To check a real app, exercise the same UI action in a running Tauri window and test the permission rules on that app's configured windows. [Tauri mock runtime reference](https://docs.rs/tauri/latest/tauri/test/index.html)
