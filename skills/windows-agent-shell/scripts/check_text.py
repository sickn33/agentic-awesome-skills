#!/usr/bin/env python3
"""Find the silent text damage Windows tooling does: mojibake, a BOM, CRLF, invalid UTF-8.

Each of these passes a casual look and a clean-looking diff:
  - mojibake: UTF-8 read as an ANSI code page and written back, so a section sign gains a
    stray capital A-circumflex and an em dash becomes three characters (Windows
    PowerShell 5.1's Get-Content | Set-Content);
  - a UTF-8 BOM: PowerShell 5.1's `Set-Content -Encoding utf8` adds one, and some JSON,
    shell and config parsers choke on it;
  - CRLF: a tool or a delegate rewrites line endings; with core.autocrlf the diff is clean
    and the working tree is not, so tests that anchor on source text fail;
  - bytes that are not UTF-8 at all.
`grep -c $'\\r'` is not a reliable CRLF count under Git Bash; this reads bytes.

    python <skill dir>/scripts/check_text.py FILE_OR_DIR ...
    python <skill dir>/scripts/check_text.py --changed [REPO]   # modified + untracked files
    python <skill dir>/scripts/check_text.py --fix-crlf FILE ...  # CRLF -> LF, nothing else
    python <skill dir>/scripts/check_text.py --self-test

Exit 1 for scan errors or remaining problems and 2 for usage errors. Use a trusted, idle checkout. Fix only individually named UTF-8 files with CRLF as the sole finding. Binary files (a NUL byte in the first 8 KB)
are skipped. CRLF is accepted in extensions listed by --crlf-ok (default: .bat,.cmd).
Mojibake is never repaired here: restore the file from the last good commit and redo the
edit, because the CP1252 range 0x80-0x9F does not round-trip and a reversal loses text.
"""
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile

CODEPAGES = ("cp1252", "cp1250")  # Western and Central European ANSI code pages
SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "venv", "dist", "out", ".next"}


def mojibake(text):
    """Runs of upper-half code-page characters that re-encode to valid multi-byte UTF-8:
    the signature of UTF-8 bytes decoded with an ANSI code page. Ordinary accented text
    ("café", "Łódź", "Ärger") does not re-encode that way, so it is not flagged."""
    hits = []
    for codec in CODEPAGES:
        run = []
        for ch in text + "\x00":
            try:
                high = ch.encode(codec)[0] >= 0x80
            except UnicodeEncodeError:
                high = False
            if high:
                run.append(ch)
                continue
            if len(run) >= 2:
                s = "".join(run)
                try:
                    fixed = s.encode(codec).decode("utf-8")
                except UnicodeDecodeError:
                    fixed = None
                if fixed and fixed != s:
                    hits.append((s, fixed))
            run = []
        if hits:
            return hits  # one code page's reading is enough; don't count the same run twice
    return hits


def check_components(path):
    candidate = Path(path).absolute()
    for part in (*reversed(candidate.parents), candidate):
        entry = os.lstat(part)
        if stat.S_ISLNK(entry.st_mode) or getattr(entry, "st_file_attributes", 0) & 0x400:
            raise OSError("refusing a symbolic link or reparse point")


def open_text_file(path, writable=False):
    check_components(path)
    access = os.O_RDWR if writable else os.O_RDONLY
    flags = access | getattr(os, "O_BINARY", 0) | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    fd = os.open(path, flags)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or (writable and info.st_nlink != 1):
            raise OSError("refusing a non-regular file or a write to a multiply linked file")
        return os.fdopen(fd, "r+b" if writable else "rb")
    except BaseException:
        os.close(fd)
        raise


def check(path, crlf_ok):
    with open_text_file(path) as fh:
        data = fh.read()
    if b"\x00" in data[:8192]:
        return None
    problems = []
    if data.startswith(b"\xef\xbb\xbf"):
        problems.append("UTF-8 BOM")
    crlf = data.count(b"\r\n")
    lone_cr = data.count(b"\r") - crlf
    if crlf and os.path.splitext(path)[1].lower() not in crlf_ok:
        problems.append(f"{crlf} CRLF line ending(s)")
    if lone_cr:
        problems.append(f"{lone_cr} bare CR(s)")
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        problems.append(f"not valid UTF-8 (byte {exc.start})")
        return problems
    hits = mojibake(text)
    if hits:
        s, fixed = hits[0]
        problems.append(f"{len(hits)} mojibake run(s), e.g. {s!r} (was {fixed!r})")
    return problems


def raise_walk_error(error):
    raise error


def files_under(paths):
    for p in paths:
        check_components(p)
        if os.path.isdir(p):
            for root, dirs, names in os.walk(p, onerror=raise_walk_error):
                dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
                for directory in dirs:
                    check_components(os.path.join(root, directory))
                for n in names:
                    yield os.path.join(root, n)
        elif os.path.isfile(p):
            yield p
        else:
            raise OSError("expected a regular file or directory")


def changed_files(repo):
    check_components(repo)
    out = subprocess.run(["git", "-C", repo, "status", "--porcelain", "-z", "--untracked-files=all"],
                         capture_output=True, check=True).stdout.decode("utf-8", "replace")
    entries = out.split("\0")
    files, i = [], 0
    while i < len(entries):
        e = entries[i]
        if len(e) > 3:
            status, name = e[:2], e[3:]
            if "R" in status or "C" in status:
                i += 1  # the next entry is the old name
            if "D" not in status:
                files.append(os.path.join(repo, name))
        i += 1
    return files


def fix_crlf(path):
    with open_text_file(path, writable=True) as handle:
        data = handle.read()
        if b"\x00" in data or b"\r" in data.replace(b"\r\n", b""):
            raise OSError("refusing binary data or mixed carriage returns")
        try:
            data.decode("utf-8-sig")
        except UnicodeDecodeError as error:
            raise OSError("refusing non-UTF-8 data") from error
        if b"\r\n" not in data:
            raise OSError("line endings changed since the scan")
        normalized = data.replace(b"\r\n", b"\n")
        handle.seek(0)
        handle.write(normalized)
        handle.truncate()
        return True


def self_test():
    with tempfile.TemporaryDirectory(prefix="check-text-") as directory:
        return test_cases(os.path.realpath(directory))


def test_cases(d):
    cases = {
        "clean.md": ("Café, Łódź, Ärger, a § and an em dash — here\n".encode("utf-8"), False),
        "ps51.md": (b"\xef\xbb\xbf" + "Section § and —\n".encode("utf-8").decode("cp1252").encode("utf-8")
                    .replace(b"\n", b"\r\n"), True),
        "cp1250.md": ("Łódź".encode("utf-8").decode("cp1250", "replace").encode("utf-8") + b"\n", True),
        "crlf.ts": (b"a\r\nb\r\n", True),
        "run.bat": (b"@echo off\r\necho hi\r\n", False),
        "latin1.txt": ("café\n".encode("latin-1"), True),
        "image.png": (b"\x89PNG\r\n\x1a\n\x00\x00", None),
    }
    failures = 0
    for name, (data, want_problem) in cases.items():
        p = os.path.join(d, name)
        with open(p, "wb") as fh:
            fh.write(data)
        got = check(p, {".bat", ".cmd"})
        ok = (got is None) if want_problem is None else (bool(got) == want_problem)
        print(("PASS  " if ok else "FAIL  ") + f"{name}: {got}")
        failures += 0 if ok else 1
    for invalid in (b"\x00\r\n", b"\xff\r\n", b"\r\r\n"):
        p = os.path.join(d, "reject.txt")
        with open(p, "wb") as fh:
            fh.write(invalid)
        try:
            fix_crlf(p)
            failures += 1
        except OSError:
            with open(p, "rb") as fh:
                failures += fh.read() != invalid
    p = os.path.join(d, "crlf.ts")
    fix_crlf(p)
    ok = not check(p, set())
    print(("PASS  " if ok else "FAIL  ") + "fix-crlf leaves a clean file")
    failures += 0 if ok else 1
    print(f"\n{failures} failure(s)")
    return 1 if failures else 0


def main(argv):
    if "--self-test" in argv:
        return self_test()
    crlf_ok = {".bat", ".cmd"}
    if "--crlf-ok" in argv:
        i = argv.index("--crlf-ok")
        if i + 1 == len(argv):
            return 2
        crlf_ok = {e.strip().lower() for e in argv[i + 1].split(",") if e.strip()}
        del argv[i:i + 2]
    do_fix = "--fix-crlf" in argv
    argv = [a for a in argv if a != "--fix-crlf"]
    if do_fix and (not argv or any(a.startswith("--") or not os.path.isfile(a) for a in argv)):
        print("--fix-crlf requires explicit file paths", file=sys.stderr)
        return 2
    if argv and argv[0] == "--changed":
        if len(argv) > 2:
            return 2
        paths = changed_files(argv[1] if len(argv) > 1 else ".")
    else:
        paths = list(files_under(argv))
    if not paths:
        if argv:
            print("No files selected.")
            return 0
        print(__doc__.strip().splitlines()[0])
        print("usage: check_text.py FILE_OR_DIR ... | --changed [REPO] | --fix-crlf FILE ... | --self-test")
        return 2
    bad = 0
    for p in paths:
        try:
            problems = check(p, crlf_ok)
        except OSError as error:
            problems = [f"not scanned: {error}"]
        if problems is None and do_fix:
            problems = ["refusing binary data"]
        if not problems:
            continue
        if do_fix and len(problems) == 1 and problems[0].endswith(" CRLF line ending(s)"):
            try:
                if fix_crlf(p):
                    problems = check(p, crlf_ok) or ["CRLF fixed"]
            except OSError as error:
                problems.append(f"CRLF not fixed: {error}")
        bad += 1 if [x for x in problems if x != "CRLF fixed"] else 0
        print(f"{p.replace(os.sep, '/')}: " + "; ".join(problems))
    return 1 if bad else 0


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass
    try:
        sys.exit(main(sys.argv[1:]))
    except (OSError, subprocess.CalledProcessError) as error:
        print(f"Scan incomplete: {error}", file=sys.stderr)
        sys.exit(1)
