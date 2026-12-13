# Verify Git Name-Status Paths

Save the Python block as `verify_git_paths.py` in a new disposable directory. Each mode initializes its own synthetic repository underneath that directory. It stops if that fixture repository already exists.

```console
python verify_git_paths.py human-columns
python verify_git_paths.py nul-records
```

The baseline should exit 1. Treating the last tab-separated column as the path drops the rename source and leaves Git's display quoting in the Unicode destination. The corrected mode should exit 0 after checking full path records and routing ownership.

```python
import argparse
import os
import re
import subprocess
from pathlib import Path


SOURCE = "library/old name.txt"
DESTINATION = "reports/r\u00e9sum\u00e9 2026.txt"
DELETED = "docs/remove me.txt"
ADDED = "reports/new.txt"


def git(repo, *args):
    env = {key: value for key, value in os.environ.items()
           if not key.upper().startswith("GIT_")}
    env["GIT_CONFIG_NOSYSTEM"] = "1"
    env["GIT_CONFIG_GLOBAL"] = os.devnull
    return subprocess.run(
        ["git", "-c", "core.quotePath=true", *args],
        cwd=repo,
        env=env,
        capture_output=True,
        check=True,
    ).stdout


def create_history(repo):
    repo.mkdir()
    git(repo, "init", "-q", "--template=", "-b", "main")
    for path, content in ((SOURCE, "stable contents\n"), (DELETED, "gone\n")):
        target = repo / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
    identity = ("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid")
    git(repo, "add", "--", ".")
    git(repo, *identity, "commit", "-qm", "before")
    (repo / "reports").mkdir()
    (repo / SOURCE).rename(repo / DESTINATION)
    (repo / DELETED).unlink()
    (repo / ADDED).write_text("new\n", encoding="utf-8")
    git(repo, "add", "-A", "--", ".")
    git(repo, *identity, "commit", "-qm", "after")


def parse_nul(raw):
    if not raw:
        return []
    if not raw.endswith(b"\x00"):
        raise ValueError("Missing final NUL")
    fields = raw[:-1].split(b"\x00")
    records = []
    index = 0
    while index < len(fields):
        status = fields[index]
        index += 1
        if status in {b"A", b"D", b"M", b"T"} or re.fullmatch(rb"M[0-9]{1,3}", status):
            count = 1
        elif re.fullmatch(rb"[RC][0-9]{1,3}", status):
            count = 2
        else:
            raise ValueError(f"Unexpected status {status!r}")
        if len(status) > 1 and int(status[1:]) > 100:
            raise ValueError(f"Invalid score {status!r}")
        paths = tuple(fields[index:index + count])
        if len(paths) != count or not all(paths):
            raise ValueError(f"Missing path for {status!r}")
        records.append((status, paths))
        index += count
    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("human-columns", "nul-records"))
    mode = parser.parse_args().mode
    repo = Path.cwd() / f"fixture-{mode}"
    print(git(Path.cwd(), "--version").decode("ascii").strip())
    create_history(repo)
    args = ("--find-renames=100%", "HEAD^", "HEAD", "--")
    owners = {"docs", "library", "reports"}
    if mode == "human-columns":
        displayed = git(repo, "diff", "--name-status", *args).decode("utf-8").splitlines()
        paths = [line.split("\t")[-1] for line in displayed]
        actual = {path.split("/", 1)[0] for path in paths}
        print("human columns:", ascii(paths))
        print("owners:", sorted(actual))
        assert actual == owners, "The human-column parser missed an affected owner"
    else:
        records = parse_nul(git(repo, "diff", "--name-status", "-z", *args))
        decoded = {(status.decode("ascii"), tuple(p.decode("utf-8") for p in paths))
                   for status, paths in records}
        assert decoded == {
            ("A", (ADDED,)),
            ("D", (DELETED,)),
            ("R100", (SOURCE, DESTINATION)),
        }
        actual = {path.split("/", 1)[0] for _, paths in decoded for path in paths}
        assert actual == owners
        assert parse_nul(git(repo, "diff", "--name-status", "-z", "HEAD", "HEAD", "--")) == []
        try:
            parse_nul(b"R100\x00only-source\x00")
        except ValueError:
            pass
        else:
            raise AssertionError("Expected an incomplete rename rejection")
        print("records:", ascii(sorted(decoded)))
        print("owners:", sorted(actual))


if __name__ == "__main__":
    main()
```

The fixture uses strict UTF-8 decoding only after checking the record structure, because its inputs are known UTF-8. The actual parser keeps raw paths. Copy status handling follows the documented record shape and is outside this rename fixture.
