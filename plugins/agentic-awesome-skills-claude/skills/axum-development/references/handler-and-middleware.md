# Verify an Axum 0.8 Handler, State Sub-Extraction, and Middleware Layer

This scratch Rust crate tests an Axum 0.8 `POST /items/{id}` route in-process with `tower::ServiceExt::oneshot`:

- `FromRef<AppState>` extracts `LimitsConfig` without coupling the handler to the whole state struct.
- `State` and `Path` precede body-consuming `Json<UpdateItem>`.
- `AppError` implements `IntoResponse` with structured JSON `{ "code": "invalid_quantity", "max": 50 }`.
- An outer `middleware::from_fn` layer attaches `x-request-id` to successful responses, domain errors, and JSON deserialization rejections alike.

## Run the Rust contract test

Create a scratch crate with this `Cargo.toml`:

```toml
[package]
name = "axum-service-example"
version = "0.1.0"
edition = "2021"

[[test]]
name = "service_contract"
path = "service_contract.rs"

[dependencies]
axum = "0.8"
http = "1"
http-body-util = "0.1"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
tokio = { version = "1", features = ["macros", "rt"] }
tower = { version = "0.5", features = ["util"] }
```

Save this as `service_contract.rs` in the scratch crate:

```rust
use axum::{
    body::Body,
    extract::{FromRef, Path, State},
    http::{header::HeaderName, HeaderValue, Request, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::post,
    Json, Router,
};
use http_body_util::BodyExt;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tower::ServiceExt;

#[derive(Clone)]
struct AppState {
    max_quantity: u32,
}

#[derive(Clone)]
struct LimitsConfig {
    max_quantity: u32,
}

impl FromRef<AppState> for LimitsConfig {
    fn from_ref(state: &AppState) -> Self {
        Self {
            max_quantity: state.max_quantity,
        }
    }
}

#[derive(Deserialize)]
struct UpdateItem {
    quantity: u32,
}

#[derive(Serialize)]
struct ItemUpdated {
    id: u64,
    quantity: u32,
}

enum AppError {
    InvalidQuantity { max: u32 },
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            AppError::InvalidQuantity { max } => (
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(json!({ "code": "invalid_quantity", "max": max })),
            )
                .into_response(),
        }
    }
}

async fn update_item(
    State(limits): State<LimitsConfig>,
    Path(id): Path<u64>,
    Json(payload): Json<UpdateItem>,
) -> Result<Json<ItemUpdated>, AppError> {
    if payload.quantity == 0 || payload.quantity > limits.max_quantity {
        return Err(AppError::InvalidQuantity {
            max: limits.max_quantity,
        });
    }
    Ok(Json(ItemUpdated {
        id,
        quantity: payload.quantity,
    }))
}

async fn attach_request_id(request: Request<Body>, next: Next) -> Response {
    let mut response = next.run(request).await;
    response.headers_mut().insert(
        HeaderName::from_static("x-request-id"),
        HeaderValue::from_static("req-test-1"),
    );
    response
}

fn build_app() -> Router {
    let state = AppState { max_quantity: 50 };
    Router::new()
        .route("/items/{id}", post(update_item))
        .layer(middleware::from_fn(attach_request_id))
        .with_state(state)
}

async fn send_json(app: Router, uri: &str, body: &str) -> Response {
    let req = Request::builder()
        .method("POST")
        .uri(uri)
        .header("content-type", "application/json")
        .body(Body::from(body.to_owned()))
        .unwrap();
    app.oneshot(req).await.unwrap()
}

#[tokio::test]
async fn updates_valid_item_and_attaches_header() {
    let resp = send_json(build_app(), "/items/42", r#"{"quantity":10}"#).await;
    assert_eq!(resp.status(), StatusCode::OK);
    assert_eq!(resp.headers().get("x-request-id").unwrap(), "req-test-1");
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    let json: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(json, json!({ "id": 42, "quantity": 10 }));
}

#[tokio::test]
async fn returns_structured_error_with_middleware_header() {
    let resp = send_json(build_app(), "/items/42", r#"{"quantity":0}"#).await;
    assert_eq!(resp.status(), StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(resp.headers().get("x-request-id").unwrap(), "req-test-1");
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    let json: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(json, json!({ "code": "invalid_quantity", "max": 50 }));
}

#[tokio::test]
async fn rejects_malformed_json_payload() {
    let resp = send_json(build_app(), "/items/42", r#"{"quantity":"bad"}"#).await;
    assert_eq!(resp.status(), StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(resp.headers().get("x-request-id").unwrap(), "req-test-1");
}
```

From the scratch crate, run `cargo fmt --check` and `cargo test`. Expect all three tests to pass without opening any listening port.
