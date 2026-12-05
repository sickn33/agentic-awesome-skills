# A workspace build hides a missing Cargo feature

The worker imports a function gated by `wire-codec/json`. The inspector requests that feature. The initial combined check passes because both members use the same normal dependency with the features combined. A separate worker check fails.

Save the block as `check_cargo_features.py` and run `python -W error check_cargo_features.py` with Python 3.11+, Cargo and rustc on PATH. It creates a fresh workspace and uses only path dependencies.

```python
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from textwrap import dedent

FILES = {
    "Cargo.toml": dedent("""
        [workspace]
        members = ["wire-codec", "worker", "inspector"]
        resolver = "2"
    """).lstrip(),
    "wire-codec/Cargo.toml": dedent("""
        [package]
        name = "wire-codec"
        version = "0.1.0"
        edition = "2021"

        [features]
        json = []
    """).lstrip(),
    "wire-codec/src/lib.rs": dedent("""
        #[cfg(feature = "json")]
        pub fn encode_json(value: u32) -> String {
            value.to_string()
        }
    """).lstrip(),
    "worker/Cargo.toml": dedent("""
        [package]
        name = "worker"
        version = "0.1.0"
        edition = "2021"

        [dependencies]
        wire-codec = { path = "../wire-codec", default-features = false }
    """).lstrip(),
    "worker/src/main.rs": dedent("""
        use wire_codec::encode_json;

        fn main() {
            assert_eq!(encode_json(42), "42");
        }
    """).lstrip(),
    "inspector/Cargo.toml": dedent("""
        [package]
        name = "inspector"
        version = "0.1.0"
        edition = "2021"

        [dependencies]
        wire-codec = { path = "../wire-codec", features = ["json"] }
    """).lstrip(),
    "inspector/src/main.rs": dedent("""
        fn main() {
            assert_eq!(wire_codec::encode_json(42), "42");
        }
    """).lstrip(),
}


def invoke(root, *args, check=False):
    return run(
        ["cargo", *args],
        cwd=root,
        capture_output=True,
        encoding="utf-8",
        check=check,
    )


def check_build(root, *scope):
    result = invoke(
        root, "check", *scope, "--locked", "--offline",
        "--message-format=json", "--target-dir", "target",
    )
    events = [json.loads(line) for line in result.stdout.splitlines() if line]
    features = [
        event["features"] for event in events
        if event["reason"] == "compiler-artifact"
        and event["target"]["name"] == "wire_codec"
    ]
    worker_errors = [
        event["message"]["code"]["code"] for event in events
        if event["reason"] == "compiler-message"
        and event["target"]["name"] == "worker"
        and event["message"]["level"] == "error"
        and event["message"]["code"] is not None
    ]
    return result.returncode, features, worker_errors


def main():
    with TemporaryDirectory() as directory:
        root = Path(directory)
        for relative, data in FILES.items():
            path = root / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(data, encoding="utf-8")
        invoke(root, "generate-lockfile", "--offline", check=True)

        workspace = check_build(root, "--workspace")
        worker_before = check_build(root, "-p", "worker")
        assert workspace == (0, [["json"]], []), workspace
        assert worker_before[0] != 0, worker_before
        assert worker_before[1] == [[]], worker_before
        assert worker_before[2] == ["E0432"], worker_before

        manifest = root / "worker" / "Cargo.toml"
        current = manifest.read_text(encoding="utf-8")
        assert current.count("default-features = false }") == 1
        corrected = current.replace('default-features = false }',
                                    'default-features = false, features = ["json"] }')
        manifest.write_text(corrected, encoding="utf-8")
        worker_after = check_build(root, "-p", "worker")
        assert worker_after == (0, [["json"]], []), worker_after
        result = invoke(
            root, "run", "-p", "worker", "--offline", "--locked",
            "--target-dir", "target", check=True,
        )

        print(json.dumps({
            "workspace_before": workspace,
            "worker_before": worker_before,
            "worker_after": worker_after,
            "worker_run_exit": result.returncode,
        }))


if __name__ == "__main__":
    main()
```

Each check reports the exit code, feature lists from the codec's compiler artifacts, and the worker's compiler error codes. The workspace check reports `json`. The initial worker check reports an empty codec feature list and `E0432`. After the manifest fix the independent check reports `json` and the worker runs its assertion successfully.
