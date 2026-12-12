---
name: shellcheck-configuration
description: "Master ShellCheck static analysis configuration and usage for shell script quality. Use when setting up linting infrastructure, fixing code issues, or ensuring script portability."
risk: critical
source: community
date_added: "2026-02-27"
---

# ShellCheck configuration and static analysis

## When to Use

Configure a shell lint gate, investigate a diagnostic or check whether a script targets the right interpreter. Use `posix-shell-pro` for a portability rewrite. Start by deciding whether the review covers a working file, the staged index or a specific commit.

## Prerequisites

Identify the installed ShellCheck version, target shells, reviewed config, script inventory and sourced files. The staged example uses Git and Python 3.

## Network and side effects

ShellCheck parses scripts without running them. External-source mode can read other files. Git may fetch missing objects. Keep private source and diagnostic logs local.

## Choose a reproducible baseline

Confirm the available options against the pinned executable. A version-controlled CI toolchain and a matching editor configuration make disagreements easier to diagnose. Review inherited settings and the filesystem visible to the analyzer. Avoid supplying credentials to lint jobs.

```sh
shellcheck --version
shellcheck --help
shellcheck --norc --shell=sh --format=gcc ./scripts/portable.sh
shellcheck --norc --shell=bash --format=gcc ./scripts/build.bash
```

These commands assume two existing files with known dialects. For a mixed tree, use accurate shebangs or a reviewed file-to-dialect mapping. Do not blanket-force Bash onto portable scripts or POSIX sh onto scripts that require Bash arrays.

Start with a small project configuration. For example, on a version supporting this optional check, a `.shellcheckrc` could contain the following line.

```text
enable=require-variable-braces
```

Run the same input with and without configuration discovery to explain any difference. `--norc` deliberately bypasses file-based configuration. Verify the pinned release's handling of project and user settings, editor configuration, inline directives and `SHELLCHECK_OPTS`.

## Example

A script accepts filenames as separate arguments. The input includes `quarter one.csv` and a literal `*.csv`. Expanding a single unquoted string can split the first name and match the second against the current directory. Preserve the argument boundaries.

```sh
#!/bin/sh
for file in "$@"; do
    printf '%s\n' "$file" || exit 1
done
```

Expect two printed lines for those two inputs, even when the working directory contains matching files. The loop retains an empty argument and skips the body when there are none. This human-readable output is unsuitable for round-tripping names containing newlines.

When a Bash caller already has an array, retain each element explicitly.

```bash
#!/usr/bin/env bash
files=('quarter one.csv' '*.csv')
for file in "${files[@]}"; do
    printf '%s\n' "$file" || exit 1
done
```

### Triage the diagnostic

| Code | Decision | Check |
| --- | --- | --- |
| SC2086 | Preserve one argument with quotes or keep multiple arguments separate | Spaces, glob characters, empty values |
| SC2206 | Build a Bash array from a defined format instead of implicit splitting | Embedded delimiters and trailing fields |
| SC2181 | Test the command directly in `if` and capture failure status immediately if needed | Nonzero result propagates correctly |
| SC2015 | Replace ambiguous `a && b || c` with explicit branches | Failure of `b` must not accidentally trigger `c` |
| SC3010 | Use POSIX test or `case` for a sh target | Check syntax with each intended shell |
| SC1091 | Verify the resolved helper and allowed source paths | Missing or unreviewed sources remain visible |

For example, distinguish a missing path from failure to write the status message. Here `file` is a required argument.

```sh
#!/bin/sh
file=${1:?provide a path}
if [ -f "$file" ]; then
    printf '%s\n' 'present' || exit 1
else
    printf '%s\n' 'no regular file detected' || exit 1
fi
```

## Inspect staged bytes

A pre-commit hook that pipes line-delimited paths into ShellCheck can break on unusual filenames and lint unstaged edits. The following local Python example reads the index from the repository root and checks changed regular `.sh` and `.bash` files by blob ID. It uses no shell interpolation, executes no project scripts, and deliberately avoids loading rc files or following external sources.

```python
import os
import subprocess
import sys

def git(*args):
    return subprocess.check_output(["git", "--no-replace-objects", *args])

if git("ls-files", "--unmerged", "-z"):
    sys.exit("Resolve index conflicts before linting")

names = git("diff", "--cached", "--no-renames", "--name-only",
            "--diff-filter=AMT", "-z").split(b"\0")
pending = {name for name in names if name.endswith((b".sh", b".bash"))}
env = dict(os.environ)
env.pop("SHELLCHECK_OPTS", None)
failed = False
checked = 0

for entry in git("ls-files", "--stage", "-z").split(b"\0"):
    if not entry:
        continue
    metadata, path = entry.split(b"\t", 1)
    if path not in pending:
        continue
    mode, oid, stage = metadata.split()
    if stage != b"0" or mode not in (b"100644", b"100755"):
        sys.exit(f"Review non-regular index entry {path!r}")
    content = git("cat-file", "blob", oid.decode("ascii"))
    print(f"Checking {path!r}", flush=True)
    result = subprocess.run(
        ["shellcheck", "--norc", "--format=gcc", "-"],
        input=content, env=env, check=False,
    )
    failed |= result.returncode != 0
    pending.remove(path)
    checked += 1

if pending:
    sys.exit("Index changed or a selected blob was unavailable")
print(f"Checked {checked} staged scripts")
sys.exit(1 if failed else 0)
```

Run this only in a trusted, stable checkout with a controlled tool path. The files need shebangs or explicit dialect directives because stdin has no filename. A missing executable, unreadable blob or analyzer failure must fail the check. A zero-file run describes this narrow scope only. Keep complete CI coverage for extensionless programs and scripts affected through shared includes.

| Staged case | Expected observation |
| --- | --- |
| Lint error staged, fix only in the working file | The staged check still reports the error |
| A filename contains a tab or newline | One blob reaches the analyzer |
| Deleted script | The removed path is excluded |
| A selected path becomes a symlink | The check stops before reading the destination |

## Configure complete CI checks

Use a clean checkout of the exact candidate. Select regular files from a reviewed inventory and record the selected, checked and failed counts. When sourced helpers are needed, restrict resolution to approved project files in an isolated workspace. Review configuration and directives before enabling source traversal. Keep changes to diagnostics visible in review.

For independent scripts in a trusted directory, a POSIX `find` implementation supporting batched execution can pass filenames as separate arguments.

```sh
find ./scripts -type f \( -name '*.sh' -o -name '*.bash' \) \
    -exec shellcheck --format=gcc {} +
```

Verify the expected files exist. A successful empty traversal can conceal a wrong directory. Preserve analyzer exit status when formatting reports. GCC output suits line annotations. For machine parsing, inspect the pinned version's JSON format and distinguish lint findings from invocation errors.

Scope a suppression to the smallest applicable command, record the invariant that makes it safe and include a regression case. Avoid blanket exclusions. Reuse a cached result only when the executable version, flags, dialect, config, script path and bytes, resolved sources and trust boundary match.

## Output

Return the checked revision, file list or count, dialects, configuration, findings by rule and location, proposed fixes, suppression reasons and unresolved coverage gaps.

## Limitations

Linting cannot prove runtime behavior or portability. The example checks staged scripts independently and assumes the index is stable. A project with sourced helpers needs a separate complete check against a consistent tree.

## References

- [ShellCheck project and options](https://github.com/koalaman/shellcheck)
- [ShellCheck diagnostic reference](https://www.shellcheck.net/wiki/)
- [SC2086](https://www.shellcheck.net/wiki/SC2086)
