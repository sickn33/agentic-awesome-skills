# Verify a Cargo package contains a compile-time asset

Save the Python block as `check_package.py`. Run `python -W error check_package.py` with Python 3.11+ and Cargo on PATH. It creates a Rust crate and tests both package configurations in a temporary directory.

The crate embeds `assets/label.txt` at compile time. The initial manifest lists only `src/**`, so the normal checkout has a file that the archive leaves out.

```python
import json
import tarfile
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

MANIFEST = '''[package]
name = "rust-package-asset-fixture"
version = "0.1.0"
edition = "2024"
description = "Synthetic fixture for Cargo packaging checks"
license = "MIT"
repository = "https://example.invalid/rust-package-asset-fixture"
include = ["src/**"]
'''
SOURCE = r'''pub const LABEL: &str = include_str!("../assets/label.txt");

#[test]
fn asset_is_available_in_the_packaged_crate() {
    assert_eq!(LABEL, "fixture-v1\n");
}
'''
ASSET = b"fixture-v1\n"

def run_cargo(root, *args, check=True):
    result = run(["cargo", *args], cwd=root, capture_output=True, text=True)
    if check:
        assert result.returncode == 0, (args, result.stdout, result.stderr)
    return result

def setup(root):
    (root / "src").mkdir()
    (root / "assets").mkdir()
    manifest = root / "Cargo.toml"
    manifest.write_text(MANIFEST, encoding="utf-8")
    (root / "src" / "lib.rs").write_text(SOURCE, encoding="utf-8")
    (root / "assets" / "label.txt").write_bytes(ASSET)
    return manifest


def main():
    with TemporaryDirectory() as directory:
        root = Path(directory)
        manifest = setup(root)
        (root / "scratch.txt").write_text("local-only fixture", encoding="utf-8")
        name = "rust-package-asset-fixture-0.1.0"
        entry = f"{name}/assets/label.txt"
        excluded = f"{name}/scratch.txt"

        local = run_cargo(root, "check", "--offline", "--target-dir", "local-target")
        run_cargo(
            root, "package", "--locked", "--offline", "--no-verify",
            "--target-dir", "missing-archive",
        )
        failed_archive = root / "missing-archive" / "package" / f"{name}.crate"
        with tarfile.open(failed_archive, "r:gz") as archive:
            assert entry not in archive.getnames()

        failed = run_cargo(
            root, "package", "--locked", "--offline", "--target-dir", "missing-verified",
            check=False,
        )
        assert failed.returncode != 0, "verification should fail when an embedded asset is missing"

        manifest.write_text(
            MANIFEST.replace('["src/**"]', '["src/**", "assets/label.txt"]'),
            encoding="utf-8",
        )
        verified = run_cargo(
            root, "package", "--locked", "--offline", "--target-dir", "fixed",
        )
        archive_path = root / "fixed" / "package" / f"{name}.crate"
        with tarfile.open(archive_path, "r:gz") as archive:
            assert excluded not in archive.getnames()
            asset = archive.extractfile(entry)
            assert asset is not None
            with asset:
                assert asset.read() == ASSET

        unpacked = root / "fixed" / "package" / name
        consumer = run_cargo(
            unpacked, "test", "--locked", "--offline",
            "--target-dir", str(root / "unpacked-test"),
        )
        print(json.dumps({
            "local_check": local.returncode,
            "missing_asset_package": failed.returncode,
            "corrected_package": verified.returncode,
            "unpacked_test": consumer.returncode,
            "included_asset": entry,
            "excluded_scratch_file": excluded,
        }))


if __name__ == "__main__":
    main()
```

The local build succeeds. The diagnostic archive lacks the input and the verified packaging run fails. Adding only the asset path makes verification pass. The fixture also checks the bytes in the archive, confirms that the scratch file is absent, and tests the crate from Cargo's unpacked directory.
