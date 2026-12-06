# Compare committed and working-tree attributes

Run with Git and Python 3.11 or later in a writable scratch directory. Save as `verify_archive_attributes.py`. Each run creates a fresh local repository and two ZIP archives. The fixture isolates Git configuration, templates, and attributes from the caller so only the fixture's own rules affect membership.

```python
import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("uncommitted", "committed"))
mode = parser.parse_args().mode

scratch = Path(tempfile.mkdtemp(prefix="git-archive-attrs-", dir=".")).resolve()
repo = scratch / "repo"
repo.mkdir()
empty_rules = scratch / "empty"
empty_rules.touch()
git_env = {key: value for key, value in os.environ.items() if not key.upper().startswith("GIT_")}
git_env.update(
    GIT_CONFIG_NOSYSTEM="1",
    GIT_CONFIG_GLOBAL=str(empty_rules),
    GIT_ATTR_NOSYSTEM="1",
)


def git(*args):
    completed = subprocess.run(
        ["git", "-c", "user.name=Archive Fixture",
         "-c", "user.email=fixture@example.invalid",
         "-c", "commit.gpgsign=false",
         "-c", f"core.attributesFile={empty_rules.as_posix()}", *args],
        cwd=repo, env=git_env, check=True, capture_output=True, text=True,
    )
    return completed.stdout.strip()


def members(name, *options):
    output = scratch / name
    git("archive", "--format=zip", f"--output={output}", *options, "HEAD")
    with ZipFile(output) as archive:
        return sorted(archive.namelist())


git("init", "--quiet", "--template=")
(repo / "README.md").write_text("Required guide\n", encoding="utf-8")
(repo / "work-notes.txt").write_text("Synthetic local notes\n", encoding="utf-8")
git("add", "--", "README.md", "work-notes.txt")
git("commit", "--quiet", "-m", "Create fixture")

(repo / ".gitattributes").write_text(
    "work-notes.txt export-ignore\n", encoding="utf-8", newline="\n"
)
if mode == "committed":
    git("add", "--", ".gitattributes")
    git("commit", "--quiet", "-m", "Set release attributes")

preview = members("preview.zip", "--worktree-attributes")
release = members("release.zip")
print(json.dumps({"mode": mode, "head": git("rev-parse", "HEAD"),
                  "preview": preview, "release": release}))
assert "README.md" in preview and "README.md" in release
assert "work-notes.txt" not in preview
assert "work-notes.txt" not in release, "Committed release contains an excluded member"
```

```powershell
python verify_archive_attributes.py uncommitted
python verify_archive_attributes.py committed
```

- `uncommitted` exits 1. Only the preview omits `work-notes.txt`.
- `committed` exits 0. Both archives omit the excluded file and retain `README.md`.
