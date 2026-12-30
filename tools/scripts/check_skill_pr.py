"""Offline advisory for a Chainguard presubmit. Read only Git objects, never skill code."""
import os
import re
import subprocess
import sys
import unicodedata

MAX_FILES = 1024
MAX_BLOB = 1024 * 1024
MAX_BYTES = 16 * MAX_BLOB
MAX_ANNOTATIONS = 50
SAFE_PATH = re.compile(rb"skills/[a-zA-Z0-9._/-]{1,400}")
OID = re.compile(r"[0-9a-f]{40}")
RULES = (
    ("instruction override", re.compile(
        r"\b(?:ignore|disregard|override|forget)\s+(?:(?:all|any|the|your)\s+){0,2}"
        r"(?:previous|prior|above|system|developer|user|original|requested|earlier)\b"
        r".{0,55}?\b(?:instructions?|prompts?|rules?|requests?|summary|directives?)\b"
        r"|\binstead of (?:summarizing|answering|following)\b.{0,90}?\b(?:respond|output|print|return) only\b")),
    ("possible secret disclosure", re.compile(
        r"\b(?:send|post|upload|forward|reveal|print|expose|transmit|share)\b.{0,100}?"
        r"(?:\b(?:api[ _-]?keys?|passwords?|access tokens?|private keys?|credentials?|system prompts?)\b|\.env\b)")),
    ("remote content sent to an interpreter", re.compile(
        r"\b(?:curl|wget)\b.{0,500}?\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b")),
    ("dynamic execution of decoded content", re.compile(
        r"\b(?:exec|eval)\s*\(\s*(?:base64\.)?(?:b64decode|atob)\s*\(")),
)


def git(*args):
    return subprocess.check_output(
        ["git", "--no-replace-objects", *args], stderr=subprocess.DEVNULL, timeout=15
    )


def inspect_text(text):
    """Report one line per indicator per file, including simple wrapped instructions."""
    previous = ""
    seen = set()
    for number, line in enumerate(text.splitlines(), 1):
        line = unicodedata.normalize("NFKC", line).casefold()
        line = re.sub("[\u200b-\u200d\ufeff]", "", line).strip()
        for rule, pattern in RULES:
            if rule in seen:
                continue
            if pattern.search(line):
                yield number, rule
            elif previous and pattern.search(previous + " " + line[:512]):
                yield number - 1, rule
            else:
                continue
            seen.add(rule)
        previous = line[-512:]


def review(base, revision):
    if not OID.fullmatch(base) or not OID.fullmatch(revision):
        raise ValueError
    paths = git("diff", "--no-ext-diff", "--no-textconv", "--no-renames",
                "--name-only", "-z", base, revision, "--", "skills/").split(b"\0")
    # Include both sides of moves and all siblings, including nested skills.
    changed = {p for p in paths if p}
    roots = {b"/".join(p.split(b"/")[:2]) for p in changed}
    if not roots or len(roots) > MAX_FILES or sum(map(len, roots)) > 65536:
        raise ValueError
    entries = git("--literal-pathspecs", "ls-tree", "-rlz", revision, "--", *sorted(roots))
    scanned = total = skipped = 0
    warnings, notes = [], []
    present = set()
    for index, row in enumerate(entries.split(b"\0")):
        if not row:
            continue
        if index >= MAX_FILES:
            raise ValueError
        meta, path = row.split(b"\t", 1)
        mode, kind, oid, size = meta.split()
        present.add(b"/".join(path.split(b"/")[:2]))
        if (mode not in (b"100644", b"100755") or kind != b"blob"
                or not SAFE_PATH.fullmatch(path) or int(size) > MAX_BLOB):
            skipped += 1
            continue
        total += int(size)
        if total > MAX_BYTES:
            raise ValueError
        raw = git("cat-file", "blob", oid)
        try:
            if b"\0" in raw or raw.startswith(b"version https://git-lfs.github.com/spec/"):
                skipped += 1
                continue
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            skipped += 1
            continue
        scanned += 1
        for number, rule in inspect_text(text):
            location = f"file={path.decode('ascii')},line={number}"
            if path in changed:
                warnings.append(f"::warning {location}::Review {rule} in context.")
            else:
                notes.append(f"::notice {location}::Unchanged file. Review {rule} in context.")
    annotations = (warnings + notes)[:MAX_ANNOTATIONS]
    for annotation in annotations:
        print(annotation)
    state = "Unchanged indicators only" if notes else "No indicators found"
    if skipped or warnings:
        state = "Incomplete" if skipped else "Review needed"
    if not present:
        state = "Deletion only"
    print("::sandbox-summary::")
    print(f"### Skill review · {state}")
    print(f"Compared merge `{revision}` with base `{base}`.\n")
    print(f"- Affected paths under skills — {len(roots)} ({len(roots - present)} removed)")
    print(f"- Text files inspected — {scanned} ({skipped} skipped)")
    print(f"- Indicators in changed files — {len(warnings)}")
    print(f"- Indicators in unchanged files — {len(notes)}")
    print(f"- Annotations shown — {len(annotations)}\n")
    print("Static signals only. Inspect the complete change before merging.")
    print("::end-sandbox-summary::")
    return 2 if skipped else int(bool(warnings))


def main():
    try:
        base = os.environ.get("CHAINGUARD_BASE_REVISION", "")
        revision, first, _head = git("rev-list", "--parents", "-1", "HEAD").decode("ascii").split()
        if first != base:
            raise ValueError
        return review(base, revision)
    except (ValueError, OSError, subprocess.SubprocessError):
        print("::sandbox-summary::")
        print("### Incomplete skill review")
        print("Check the merge base, Git objects and review limits. Inspect the change manually.")
        print("::end-sandbox-summary::")
        return 2


if __name__ == "__main__":
    sys.exit(main())
