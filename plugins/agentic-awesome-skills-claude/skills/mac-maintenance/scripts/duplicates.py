"""Find identical local files within one user-selected directory. Read only."""
from apfs import storage
import argparse
from collections import defaultdict
import hashlib
import json
import os
from pathlib import Path
import stat

SKIP = {"Library", "node_modules", "vendor", "target", ".git"}
BUNDLES = (".app", ".bundle", ".photoslibrary", ".framework", ".pages", ".rtfd", ".icloud")


def identity(s):
    return (s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns, s.st_ctime_ns)


def digest(path, expected, sample):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        if identity(os.fstat(fd)) != expected:
            raise OSError("file changed")
        result = hashlib.sha256()
        if sample:
            result.update(stream.read(65536))
        else:
            for block in iter(lambda: stream.read(1048576), b""):
                result.update(block)
        if identity(os.fstat(fd)) != expected or identity(path.lstat()) != expected:
            raise OSError("file changed")
        return result.hexdigest()


def scan(root, minimum):
    device = root.stat().st_dev
    sizes = defaultdict(list)
    seen = set()
    skipped = 0
    pending = [root]
    while pending:
        directory = pending.pop()
        try:
            with os.scandir(directory) as entries:
                for entry in entries:
                    if entry.name.startswith(".") or entry.name in SKIP or entry.name.lower().endswith(BUNDLES):
                        continue
                    try:
                        s = entry.stat(follow_symlinks=False)
                    except OSError:
                        skipped += 1
                        continue
                    if s.st_dev != device or getattr(s, "st_flags", 0) & 0x40000000:
                        continue
                    path = Path(entry.path)
                    if stat.S_ISDIR(s.st_mode):
                        pending.append(path)
                    elif stat.S_ISREG(s.st_mode) and s.st_size >= minimum and s.st_ino not in seen:
                        seen.add(s.st_ino)
                        sizes[s.st_size].append((path, identity(s)))
        except OSError:
            skipped += 1
    groups = sizes.values()
    for sample in (True, False):
        matched = defaultdict(list)
        for group in groups:
            if len(group) < 2:
                continue
            for path, expected in group:
                try:
                    matched[(expected[2], digest(path, expected, sample))].append((path, expected))
                except OSError:
                    skipped += 1
        groups = matched.values()
    return {"groups": [{"logical_bytes_each": size, "sha256": key,
                        "paths": sorted(str(p) for p, _ in group),
                        "storage_by_path": {str(p): storage(p) for p, _ in group}}
                       for (size, key), group in matched.items() if len(group) > 1],
            "errors_or_changes": skipped}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--min-bytes", type=int, default=1048576)
    args = parser.parse_args()
    root = args.root.expanduser().absolute()
    if not root.is_dir() or root.is_symlink() or args.min_bytes < 1:
        parser.error("Choose a local directory and positive minimum size")
    print(json.dumps(scan(root, args.min_bytes), indent=2))
