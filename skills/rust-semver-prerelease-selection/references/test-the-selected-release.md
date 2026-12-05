# Test the selected release

The stable channel accepts compatible releases from `1.2.3`. The preview channel also accepts prereleases of `1.3.0` starting at `beta.2`. The fixture uses an unsorted catalog and tests Rust 1.99.1 with semver 1.0.28 on Windows.

## Create a scratch crate

Save this manifest as `Cargo.toml`.

```toml
[package]
name = "semver-prerelease-selection-example"
version = "0.1.0"
edition = "2021"

[dependencies]
semver = "=1.0.28"
```

Save this source as `src/main.rs`.

```rust
use semver::{Version, VersionReq};

fn select<'a>(
    catalog: &'a [Version],
    stable: &VersionReq,
    preview: Option<&VersionReq>,
) -> Option<&'a Version> {
    catalog
        .iter()
        .filter(|candidate| {
            if candidate.pre.is_empty() {
                stable.matches(candidate)
            } else {
                preview.is_some_and(|rule| rule.matches(candidate))
            }
        })
        .max_by(|left, right| left.cmp_precedence(right))
}

fn main() -> Result<(), semver::Error> {
    let stable = VersionReq::parse("^1.2.3")?;
    let older_preview = VersionReq::parse(">=1.2.3-beta.1, <2.0.0")?;
    let target_preview = VersionReq::parse(">=1.3.0-beta.2, <1.3.0")?;
    let expected_preview = Version::parse("1.3.0-beta.10")?;
    let stable_version = Version::parse("1.2.4")?;
    let mut catalog = [
        "1.3.0-beta.10",
        "2.0.0",
        "1.3.0-beta.2",
        "1.4.0-beta.1",
        "1.2.4",
        "1.3.0-beta.1",
        "1.2.3-beta.2",
    ]
    .into_iter()
    .map(Version::parse)
    .collect::<Result<Vec<_>, _>>()?;

    assert!(older_preview.matches(&Version::parse("1.2.3-beta.2")?));
    assert!(!older_preview.matches(&expected_preview));
    assert!(!target_preview.matches(&Version::parse("1.4.0-beta.1")?));
    assert!(!target_preview.matches(&Version::parse("1.3.0-beta.1")?));
    assert!(target_preview.matches(&Version::parse("1.3.0-rc.1")?));

    let stable_pick = select(&catalog, &stable, None).unwrap();
    let preview_pick = select(&catalog, &stable, Some(&target_preview)).unwrap();
    println!("stable={stable_pick} preview={preview_pick}");
    assert_eq!(stable_pick, &stable_version);
    assert_eq!(preview_pick, &expected_preview);

    let release = Version::parse("1.3.0")?;
    assert!(!target_preview.matches(&release));
    catalog.push(release.clone());
    for policy in [None, Some(&target_preview)] {
        assert_eq!(select(&catalog, &stable, policy), Some(&release));
    }
    Ok(())
}
```

## Reproduce an omitted prerelease

In a scratch copy, pass the older release-line requirement into the preview selector.

```diff
-    let preview_pick = select(&catalog, &stable, Some(&target_preview)).unwrap();
+    let preview_pick = select(&catalog, &stable, Some(&older_preview)).unwrap();
```

Run both commands from the scratch crate.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The pinned library must be available in Cargo's cache. Populate it from the configured registry first if needed.

The old requirement admitted the `1.2.3` prerelease line and skipped `1.3.0-beta.10`. Both modes reported `1.2.4`, so the preview-selection assertion failed with exit 101.

## Verify preview and stable selection

Restore the full Rust block and rerun `cargo run --locked --offline`.

```text
stable=1.2.4 preview=1.3.0-beta.10
```

The intended line beats the stable fallback in preview mode. The earlier beta and an unrelated release line did not match the preview rule. The fixture also checked that `rc.1` meets the same numeric range and that adding final `1.3.0` makes both modes select it through the stable rule.

The example uses one in-memory list and no build metadata. It does not exercise an actual package registry or dependency resolver.
