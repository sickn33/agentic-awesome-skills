"""Compare storage by immediate child directory. Reads metadata, never file contents."""
import argparse
import datetime
import html
import json
import os
from pathlib import Path
import stat


def scan(root):
    info = root.stat()
    entries = {}
    seen = set()
    errors = []

    def error(exc):
        if len(errors) < 20:
            errors.append(str(exc))

    for base, dirs, files, fd in os.fwalk(root, onerror=error):
        for name in list(dirs):
            try:
                sub = os.stat(name, dir_fd=fd, follow_symlinks=False)
                if sub.st_dev != info.st_dev or not stat.S_ISDIR(sub.st_mode):
                    dirs.remove(name)
            except OSError as exc:
                error(exc)
                dirs.remove(name)
        dirs.sort()
        relative = Path(base).relative_to(root)
        for name in sorted(files):
            try:
                s = os.stat(name, dir_fd=fd, follow_symlinks=False)
            except OSError as exc:
                error(exc)
                continue
            if s.st_dev != info.st_dev or not stat.S_ISREG(s.st_mode):
                continue
            if s.st_nlink > 1:
                if s.st_ino in seen:
                    continue
                seen.add(s.st_ino)
            key = relative.parts[0] if relative.parts else name
            entries[key] = entries.get(key, 0) + s.st_blocks * 512
    return dict(schema=1, root=str(root), device=info.st_dev, inode=info.st_ino,
                timestamp=datetime.datetime.now().astimezone().isoformat(),
                allocated_file_bytes=entries, error_sample=errors)


def private_write(path, content):
    with open(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as output:
        output.write(content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--snapshot", type=Path)
    parser.add_argument("--compare", type=Path)
    parser.add_argument("--html", type=Path)
    args = parser.parse_args()
    root = args.root.expanduser().resolve(strict=True)
    if not root.is_dir():
        parser.error("expected a directory")
    report = scan(root)
    sizes = report["allocated_file_bytes"]
    delta = {}
    if args.compare:
        previous = json.loads(args.compare.read_text())
        if any(previous[k] != report[k] for k in ("schema", "root", "device", "inode")):
            parser.error("baseline refers to a different root or volume")
        old = previous["allocated_file_bytes"]
        delta = {k: sizes.get(k, 0) - old.get(k, 0) for k in sizes.keys() | old.keys()}
        report["baseline_partial"] = bool(previous["error_sample"])
    if args.snapshot:
        private_write(args.snapshot, json.dumps(report, ensure_ascii=False))
    keys = sorted(sizes.keys() | delta.keys(), key=lambda k: (-sizes.get(k, 0), k))
    if args.html:
        rows = "".join(f"<tr><td>{html.escape(k)}</td><td>{sizes.get(k, 0):,}</td>"
                       f"<td>{delta[k]:+,}</td></tr>" if k in delta else
                       f"<tr><td>{html.escape(k)}</td><td>{sizes[k]:,}</td><td>—</td></tr>" for k in keys)
        warning = "Partial coverage." if report["error_sample"] or report.get("baseline_partial") else ""
        private_write(args.html, '<!doctype html><html lang="en"><meta charset="utf-8">'
                      '<title>Mac Storage</title><style>body{font:16px system-ui;max-width:65em;margin:3em auto}'
                      'td,th{padding:.4em 1em;text-align:left}</style>'
                      f'<h1>{html.escape(str(root))}</h1><p>{report["timestamp"]} {warning}</p>'
                      '<p>Allocated file bytes. APFS clones can share blocks.</p>'
                      '<table><tr><th>Item<th>Allocated bytes<th>Change</tr>'+rows+'</table></html>')
    print(json.dumps(dict(root=str(root), error_sample=report["error_sample"],
                          baseline_partial=report.get("baseline_partial"),
                          largest=[(k, sizes.get(k, 0)) for k in keys[:20]],
                          changes=sorted(((k,v) for k,v in delta.items() if v),
                                         key=lambda kv: -abs(kv[1]))[:20]), ensure_ascii=False))


if __name__ == "__main__":
    main()
