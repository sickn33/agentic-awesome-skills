# Accept agreeing legacy and canonical field names

The old JSON key is `refreshSeconds` and the canonical spelling is `refresh_seconds`. This reader accepts either key or two equal values, requires a non-null integer, and serializes the canonical name. The tests ran on Windows with Rust 1.99.1, Serde 1.0.229, and serde_json 1.0.154.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "serde-field-alias-example"
version = "0.1.0"
edition = "2021"

[dependencies]
serde = { version = "=1.0.229", features = ["derive"] }
serde_json = "=1.0.154"
```

Save this Rust block as `src/lib.rs`.

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "SettingsWire")]
pub struct Settings {
    refresh_seconds: u32,
}

#[derive(Deserialize)]
struct SettingsWire {
    #[serde(default, deserialize_with = "present_u32")]
    refresh_seconds: Option<u32>,
    #[serde(rename = "refreshSeconds", default, deserialize_with = "present_u32")]
    legacy_refresh_seconds: Option<u32>,
}

fn present_u32<'de, D>(deserializer: D) -> Result<Option<u32>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    u32::deserialize(deserializer).map(Some)
}

impl TryFrom<SettingsWire> for Settings {
    type Error = &'static str;

    fn try_from(wire: SettingsWire) -> Result<Self, Self::Error> {
        let refresh_seconds = match (wire.refresh_seconds, wire.legacy_refresh_seconds) {
            (Some(current), Some(legacy)) if current != legacy => {
                return Err("refresh_seconds and refreshSeconds disagree");
            }
            (Some(value), _) | (None, Some(value)) => value,
            (None, None) => return Err("missing refresh_seconds"),
        };
        Ok(Self { refresh_seconds })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::error::Category;
    use serde_json::{from_str, json, to_value};

    #[test]
    fn accepts_either_name_and_emits_only_the_canonical_name() {
        for input in [r#"{"refresh_seconds":0}"#, r#"{"refreshSeconds":0}"#] {
            let settings: Settings = from_str(input).unwrap();
            assert_eq!(settings.refresh_seconds, 0);
            assert_eq!(to_value(settings).unwrap(), json!({"refresh_seconds": 0}));
        }
    }

    #[test]
    fn accepts_agreeing_distinct_names_in_either_order() {
        for input in [
            r#"{"refresh_seconds":30,"refreshSeconds":30}"#,
            r#"{"refreshSeconds":30,"refresh_seconds":30}"#,
        ] {
            let settings: Settings = from_str(input).unwrap();
            assert_eq!(settings.refresh_seconds, 30);
        }
    }

    #[test]
    fn rejects_disagreement_and_repeated_literal_keys() {
        for input in [
            r#"{"refresh_seconds":30,"refreshSeconds":10}"#,
            r#"{"refreshSeconds":10,"refresh_seconds":30}"#,
            r#"{"refresh_seconds":30,"refresh_seconds":30}"#,
            r#"{"refreshSeconds":30,"refreshSeconds":30}"#,
        ] {
            assert_eq!(
                from_str::<Settings>(input).unwrap_err().classify(),
                Category::Data
            );
        }
    }

    #[test]
    fn missing_null_and_wrong_types_remain_errors() {
        for input in [
            "{}",
            r#"{"refresh_seconds":null}"#,
            r#"{"refresh_seconds":30,"refreshSeconds":null}"#,
            r#"{"refresh_seconds":"30"}"#,
        ] {
            assert_eq!(
                from_str::<Settings>(input).unwrap_err().classify(),
                Category::Data
            );
        }
    }
}
```

## Reproduce the failure

In a scratch copy, replace the section after the Serde imports and before the `#[cfg(test)]` module with this type.

```rust
#[derive(Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Settings {
    #[serde(alias = "refreshSeconds")]
    refresh_seconds: u32,
}
```

Run these commands from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo test --locked --offline
```

The pinned dependencies must be available in Cargo's local cache. Populate it from the configured registry first if needed.

The alias variant recognized either spelling alone. The agreeing pair failed with a data error for duplicate `refresh_seconds`. Cargo reported three passing tests and one failure, with exit code 101.

## Verify the compatibility policy

Restore the complete library and rerun `cargo test --locked --offline`. All four tests passed. The reader accepted agreeing pairs in either order, retained a concrete zero, and rejected conflicting values, repeated literal names, missing input, null, and a string where an integer is required. Serialization emitted only `refresh_seconds`.

This example exercises raw JSON with the current reader and writer. It does not establish compatibility with existing deployed readers or with other Serde formats.
