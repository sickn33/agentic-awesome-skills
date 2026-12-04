# Distinguish direct and recursive assets

The direct selector should capture a banner in the `assets` directory. The recursive selector should also capture a tile inside `assets/icons`. The example uses native path joins and four synthetic paths. Tested on Windows with Rust 1.99.1 and globset 0.4.21.

## Create a scratch crate

Save the manifest as `Cargo.toml`.

```toml
[package]
name = "globset-path-separator-example"
version = "0.1.0"
edition = "2021"

[dependencies]
globset = "=0.4.21"
```

Save the Rust block as `src/main.rs`.

```rust
use globset::{GlobBuilder, GlobMatcher};
use std::path::{Path, PathBuf};

fn matches(matcher: &GlobMatcher, candidates: &[(&'static str, PathBuf)]) -> Vec<&'static str> {
    candidates
        .iter()
        .filter_map(|(name, path)| matcher.is_match(path).then_some(*name))
        .collect()
}

fn main() -> Result<(), globset::Error> {
    let assets = Path::new("assets");
    let candidates = [
        ("banner", assets.join("banner.png")),
        ("tile", assets.join("icons").join("tile.png")),
        ("text", assets.join("notes.txt")),
        ("archive", Path::new("assets-old").join("logo.png")),
    ];
    let direct = GlobBuilder::new("assets/*.png")
        .literal_separator(true)
        .build()?
        .compile_matcher();
    let recursive = GlobBuilder::new("assets/**/*.png")
        .literal_separator(true)
        .build()?
        .compile_matcher();

    let direct_names = matches(&direct, &candidates);
    let recursive_names = matches(&recursive, &candidates);
    println!("direct={direct_names:?} recursive={recursive_names:?}");
    assert_eq!(recursive_names, ["banner", "tile"]);
    assert_eq!(direct_names, ["banner"]);
    Ok(())
}
```

## Reproduce the nested match

In a scratch copy, replace the direct matcher with the default builder configuration.

```diff
-    let direct = GlobBuilder::new("assets/*.png")
-        .literal_separator(true)
-        .build()?
-        .compile_matcher();
+    let direct = globset::Glob::new("assets/*.png")?.compile_matcher();
```

Run the commands from the crate directory.

```powershell
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
cargo run --locked --offline
```

The pinned dependencies must be in Cargo's local cache. Populate it from the configured registry first if needed.

The direct and recursive lists both contained `["banner", "tile"]`. The assertion on direct-child selection failed and the executable exited 101.

## Verify the selected lists

Restore the complete Rust block and rerun `cargo run --locked --offline`. Both list assertions passed.

```text
direct=["banner"] recursive=["banner", "tile"]
```

Both patterns omitted the text file and the similarly named sibling directory. The program uses in-memory paths and leaves walker behavior and build outputs outside the test.
