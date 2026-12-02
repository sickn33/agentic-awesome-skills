# Update a nullable profile property

An existing profile has the display name `Before`. Sending `{}` leaves it intact. Sending `{"displayName":null}` clears it. A string, including an empty string, replaces the display name.

The unadapted struct maps both omitted and null to outer `None`. The adapted struct preserves the request state, serializes it back to the same JSON value, and applies it to a fresh profile for each case. The fixture declares strict property names and checks both an unexpected name and a numeric value.

Create a scratch directory with a `src` subdirectory. Save the two blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "serde-partial-updates-example"
version = "0.1.0"
edition = "2021"

[dependencies]
serde = { version = "=1.0.229", features = ["derive"] }
serde_json = "=1.0.154"
serde_with = { version = "=3.25.0", default-features = false }
```

```rust
use serde::{Deserialize, Serialize};
use serde_json::json;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DefaultOptions {
    display_name: Option<Option<String>>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ProfilePatch {
    #[serde(
        default,
        with = "serde_with::rust::double_option",
        skip_serializing_if = "Option::is_none"
    )]
    display_name: Option<Option<String>>,
}

struct Profile {
    display_name: Option<String>,
    language: &'static str,
}

impl ProfilePatch {
    fn apply(self, profile: &mut Profile) {
        if let Some(display_name) = self.display_name {
            profile.display_name = display_name;
        }
    }
}

fn main() -> serde_json::Result<()> {
    let omitted: DefaultOptions = serde_json::from_str("{}")?;
    let explicit_null: DefaultOptions = serde_json::from_str(r#"{"displayName":null}"#)?;
    assert_eq!(omitted.display_name, None);
    assert_eq!(explicit_null.display_name, None);

    let cases = [
        (json!({}), None, Some("Before")),
        (json!({"displayName": null}), Some(None), None),
        (
            json!({"displayName": "After"}),
            Some(Some("After")),
            Some("After"),
        ),
        (json!({"displayName": ""}), Some(Some("")), Some("")),
    ];

    for (request, expected_state, expected_name) in cases {
        let patch: ProfilePatch = serde_json::from_value(request.clone())?;
        let decoded = patch.display_name.as_ref().map(|value| value.as_deref());
        assert_eq!(decoded, expected_state);
        assert_eq!(serde_json::to_value(&patch)?, request);

        let mut profile = Profile {
            display_name: Some("Before".to_owned()),
            language: "en",
        };
        patch.apply(&mut profile);
        assert_eq!(profile.display_name.as_deref(), expected_name);
        assert_eq!(profile.language, "en");
    }

    assert!(serde_json::from_value::<ProfilePatch>(json!({"displayName": 5})).is_err());
    assert!(serde_json::from_value::<ProfilePatch>(json!({"display_name": null})).is_err());
    println!("default collapsed omission and null. Typed patch preserved four inputs.");
    Ok(())
}
```

Run the following commands. Omit `--offline` if the pinned dependencies need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

A successful run checks the default behavior, all four patched outcomes, and both malformed inputs. For a real endpoint, assert the final stored outcome with the endpoint's normal update and persistence path.
