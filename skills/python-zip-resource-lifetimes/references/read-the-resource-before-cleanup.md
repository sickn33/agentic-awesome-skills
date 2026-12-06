# Read a zipped resource before its path is cleaned up

Save as `verify_resource.py` and run from a scratch directory with Python 3.11 or later. It creates a package with one JSON resource and confirms that Python actually imports it from the generated archive.

```python
import argparse
import importlib
import json
from importlib import resources
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from zipimport import zipimporter


def load_rules(path):
    return json.loads(path.read_text(encoding="utf-8"))


def verify(archive, read_later):
    name = "synthetic_zip_rules"
    with ZipFile(archive, "w") as bundle:
        bundle.writestr(f"{name}/__init__.py", "")
        bundle.writestr(f"{name}/rules.json", '{"threshold": 12}')

    archive_entry = str(archive)
    assert name not in sys.modules
    sys.path.insert(0, archive_entry)
    try:
        package = importlib.import_module(name)
        assert isinstance(package.__spec__.loader, zipimporter)
        with resources.as_file(resources.files(package).joinpath("rules.json")) as path:
            inside = path.is_file()
            parsed = None if read_later else load_rules(path)
        after = path.exists()
        error = None
        if read_later:
            try:
                parsed = load_rules(path)
            except FileNotFoundError:
                error = "FileNotFoundError"
        return {"exists_inside": inside, "exists_after": after, "parsed": parsed, "error": error}
    finally:
        sys.path.remove(archive_entry)
        sys.path_importer_cache.pop(archive_entry, None)
        sys.modules.pop(name, None)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--read-later", action="store_true")
    args = cli.parse_args()
    with TemporaryDirectory(dir=".") as scratch:
        result = verify(Path(scratch).resolve() / "rules fixture.zip", args.read_later)
    print(json.dumps(result), flush=True)
    assert result == {
        "exists_inside": True,
        "exists_after": False,
        "parsed": {"threshold": 12},
        "error": None,
    }, "a path-only consumer must finish reading while the resource is available"
```

```text
python verify_resource.py --read-later
python verify_resource.py
```

The delayed read reports `FileNotFoundError` and fails. The corrected run parses the value while the extracted file exists. The context then removes the file and the parsed threshold remains available.
