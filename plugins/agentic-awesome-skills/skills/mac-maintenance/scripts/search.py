"""Read-only, bounded metadata search within one macOS volume."""
import argparse
import heapq
import json
import os
from pathlib import Path
import stat
import time
import unicodedata


def folded(value):
    return unicodedata.normalize("NFC", value).casefold()


def search(root, query, minimum, days, limit):
    query = folded(query)
    device = root.stat().st_dev
    pending = [root]
    matches = skipped = 0
    largest = []
    cutoff = time.time() - days * 86400
    while pending:
        directory = pending.pop()
        try:
            with os.scandir(directory) as entries:
                for entry in entries:
                    try:
                        info = entry.stat(follow_symlinks=False)
                    except OSError:
                        skipped += 1
                        continue
                    if info.st_dev != device:
                        continue
                    if stat.S_ISDIR(info.st_mode):
                        pending.append(entry.path)
                    elif (stat.S_ISREG(info.st_mode) and query in folded(entry.name)
                          and info.st_size >= minimum and (days == 0 or info.st_mtime <= cutoff)):
                        matches += 1
                        item = (info.st_size, entry.path, info.st_blocks * 512)
                        if len(largest) < limit:
                            heapq.heappush(largest, item)
                        else:
                            heapq.heappushpop(largest, item)
        except OSError:
            skipped += 1
    return dict(matches=matches, inaccessible=skipped, files=[
        dict(path=p, logical_bytes=s, allocated_bytes=a) for s, p, a in sorted(largest, reverse=True)
    ])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--name", default="")
    parser.add_argument("--min-mib", type=int, default=0)
    parser.add_argument("--older-days", type=int, default=0)
    parser.add_argument("--limit", type=int, default=30)
    args = parser.parse_args()
    root = args.root.expanduser().absolute()
    if root.is_symlink() or not root.is_dir() or min(args.min_mib, args.older_days) < 0 or args.limit < 1:
        parser.error("Choose a directory, nonnegative thresholds and a positive limit.")
    print(json.dumps(search(root, args.name, args.min_mib * 1048576, args.older_days, args.limit), indent=2))
