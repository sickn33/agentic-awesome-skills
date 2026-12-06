# Verify the selected Cargo patch candidate

Use an empty Cargo project. This example creates three local implementations of a fictional package. The consumer requires major version one. Cargo starts by locking version 1.0.0, then sees compatible 1.1.0 and incompatible 2.0.0 as additional candidates.

Save as `Cargo.toml`.

```toml
[package]
name = "patch-candidate-check"
version = "0.1.0"
edition = "2021"

[dependencies]
aas-fixture-layout-label = "1"

[patch.crates-io]
baseline = { package = "aas-fixture-layout-label", path = "baseline" }
```

Save as `src/main.rs`.

```rust
fn main() {
    let expected = std::env::args()
        .nth(1)
        .expect("pass the expected implementation");
    let actual = aas_fixture_layout_label::implementation();
    assert_eq!(
        actual, expected,
        "Cargo selected a different patch candidate"
    );
    println!("Selected implementation: {actual}");
}
```

Run from Windows PowerShell. The script changes the scratch manifest and lockfile.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false

function Write-Candidate($directory, $version, $label) {
    New-Item -ItemType Directory -Path "$directory/src" | Out-Null
    @"
[package]
name = "aas-fixture-layout-label"
version = "$version"
edition = "2021"
"@ | Set-Content -LiteralPath "$directory/Cargo.toml" -Encoding utf8
    @"
pub fn implementation() -> &'static str {
    "$label"
}
"@ | Set-Content -LiteralPath "$directory/src/lib.rs" -Encoding utf8
}

function Assert-Selected($version, $directory, $requireLock) {
    $argsForMetadata = @('metadata', '--format-version', '1', '--offline')
    if ($requireLock) { $argsForMetadata += '--locked' }
    $raw = cargo @argsForMetadata
    if ($LASTEXITCODE -ne 0) { throw 'cargo metadata failed' }
    $metadata = $raw | ConvertFrom-Json
    $rootNode = $metadata.resolve.nodes | Where-Object id -EQ $metadata.resolve.root
    $dependency = $rootNode.deps | Where-Object name -EQ 'aas_fixture_layout_label'
    $selected = $metadata.packages | Where-Object id -EQ $dependency.pkg
    $expectedManifest = (Resolve-Path -LiteralPath "$directory/Cargo.toml").Path
    if ($selected.version -ne $version -or $selected.manifest_path -ne $expectedManifest) {
        throw "Expected $expectedManifest for $version, saw $($selected.manifest_path) at $($selected.version)"
    }
    "Metadata selected $version from $directory"
}

Write-Candidate 'baseline' '1.0.0' 'baseline'
cargo generate-lockfile --offline
if ($LASTEXITCODE -ne 0) { throw 'Could not resolve baseline' }
Assert-Selected '1.0.0' 'baseline' $true
cargo run --locked --offline -- baseline
if ($LASTEXITCODE -ne 0) { throw 'Baseline build failed' }

Write-Candidate 'candidate' '1.1.0' 'candidate'
Write-Candidate 'incompatible' '2.0.0' 'incompatible'
@'
candidate = { package = "aas-fixture-layout-label", path = "candidate" }
incompatible = { package = "aas-fixture-layout-label", path = "incompatible" }
'@ | Add-Content -LiteralPath 'Cargo.toml' -Encoding utf8
Assert-Selected '1.0.0' 'baseline' $false
cargo run --locked --offline -- candidate
if ($LASTEXITCODE -ne 101) { throw 'Expected the assertion about the selected implementation to fail' }

cargo update --offline -p aas-fixture-layout-label --precise 1.1.0
if ($LASTEXITCODE -ne 0) { throw 'Targeted lockfile update failed' }
Assert-Selected '1.1.0' 'candidate' $true
cargo run --locked --offline -- candidate
if ($LASTEXITCODE -ne 0) { throw 'Patched build failed' }
```

The first run reads from the `baseline` manifest and prints its label. After adding the candidates, Cargo still selects the locked baseline. The intentionally failing runtime assertion observes `baseline` while expecting `candidate` and exits 101. The targeted update selects version 1.1.0 and the locked run prints `candidate`. Unused-patch warnings are expected because the example keeps competing candidates in the manifest. The checks resolve the dependency edge and compare the selected package version and manifest path.
