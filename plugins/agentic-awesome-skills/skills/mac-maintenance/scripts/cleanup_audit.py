"""Read-only inventory of registered Git worktrees and local temporary items."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import stat
import subprocess
import tempfile
import time

TEMP_PREFIXES = ("aas-", "git-", "tmp.", "temp.", "TemporaryDirectory.")
BACKUP_MARKERS = ("backup", "snapshot", "recovery")
DATALESS = 0x40000000


def remaining(deadline, ceiling):
    seconds = min(deadline - time.monotonic(), ceiling)
    if seconds <= 0:
        raise TimeoutError("audit time budget exhausted")
    return seconds


def ancestors(paths):
    return {parent for path in paths for parent in (path, *path.parents)}


def open_paths(deadline):
    """Collect file and working-directory paths visible to the current account."""
    try:
        result = subprocess.run(
            ["/usr/sbin/lsof", "-nP", "-a", "-u", str(os.getuid()), "-F0pn"],
            capture_output=True, timeout=remaining(deadline, 8),
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    if result.returncode or result.stderr:
        return None
    fields = (field.lstrip(b"\n") for field in result.stdout.split(b"\0"))
    paths = set()
    for field in fields:
        if field.startswith(b"n/"):
            try:
                paths.add(Path(os.fsdecode(field[1:])).resolve())
            except (OSError, RuntimeError):
                return None
    return ancestors(paths)


def identity(info):
    return [info.st_dev, info.st_ino, info.st_mtime_ns, info.st_ctime_ns]


def measure(path, deadline, device=None):
    """Measure without following links, changing files, or crossing mountpoints."""
    end = time.monotonic() + remaining(deadline, 4)
    root = path.lstat()
    newest = max(root.st_mtime, root.st_ctime)
    allocated, seen, flags = 0, set(), set()
    if device is not None and device != root.st_dev:
        return 0, newest, {"different_volume"}, identity(root)
    allowed_root = stat.S_ISDIR(root.st_mode) or stat.S_ISREG(root.st_mode)
    if not allowed_root or getattr(root, "st_flags", 0) & DATALESS:
        return 0, newest, {"special_file_or_placeholder"}, identity(root)

    def tally(entry):
        nonlocal newest, allocated
        newest = max(newest, entry.st_mtime, entry.st_ctime)
        if entry.st_uid != os.getuid():
            flags.add("other_owner")
        if getattr(entry, "st_flags", 0) & DATALESS:
            flags.add("special_file_or_placeholder")
            return False
        if entry.st_dev != root.st_dev:
            flags.add("different_volume")
            return False
        if stat.S_ISREG(entry.st_mode):
            if entry.st_nlink > 1:
                flags.add("hard_links")
            if entry.st_ino not in seen:
                allocated += entry.st_blocks * 512
                if entry.st_nlink > 1:
                    seen.add(entry.st_ino)
        elif not stat.S_ISDIR(entry.st_mode):
            flags.add("special_file_or_placeholder")
            return False
        return True

    tally(root)
    if stat.S_ISDIR(root.st_mode):
        try:
            def onerror(_error):
                flags.add("inaccessible")

            for base, directories, files, fd in os.fwalk(path, onerror=onerror):
                directory_names = set(directories)
                for name in (*directories, *files):
                    remaining(end, 4)
                    if name == ".git":
                        flags.add("git_metadata" if base == str(path) else "nested_git_metadata")
                    try:
                        safe = tally(os.stat(name, dir_fd=fd, follow_symlinks=False))
                    except OSError:
                        flags.add("inaccessible")
                        safe = False
                    if name in directory_names and not safe:
                        directories.remove(name)
        except TimeoutError:
            flags.add("size_budget_exhausted")
        except OSError:
            flags.add("inaccessible")
        if (path / "HEAD").is_file() and (path / "objects").is_dir():
            flags.add("git_metadata")
    if identity(root) != identity(path.lstat()):
        flags.add("changed_during_scan")
    return allocated, newest, flags, identity(root)


def git(path, deadline, *args):
    env = os.environ.copy()
    for key in ("GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_NAMESPACE"):
        env.pop(key, None)
    env.update(GIT_OPTIONAL_LOCKS="0", GIT_NO_LAZY_FETCH="1", GIT_TERMINAL_PROMPT="0")
    result = subprocess.run(
        ["/usr/bin/git", "-C", path, "-c", "core.fsmonitor=false", *args],
        env=env, capture_output=True, timeout=remaining(deadline, 10),
    )
    if result.returncode:
        raise ValueError(f"Git {args[0]} failed for {path}")
    return result.stdout


def registered_worktrees(repo, deadline):
    records = []
    for field in git(repo, deadline, "worktree", "list", "--porcelain", "-z").split(b"\0"):
        key, _, value = os.fsdecode(field).partition(" ")
        if key == "worktree":
            records.append({"path": Path(value)})
        elif key and records:
            records[-1][key] = value or True
    return records


def worktree_evidence(record, repo, common_dir, deadline, fetched_refs):
    path = record["path"]
    blocked = {key for key in ("bare", "locked", "prunable") if key in record}
    review = set()
    branch = record.get("branch")
    evidence = {"head": record.get("HEAD"), "branch": branch, "detached": "detached" in record}
    if not blocked:
        try:
            if not (path / ".git").is_file():
                raise ValueError("linked worktree registration is missing")
            head = evidence["head"]
            registration = git(path, deadline, "rev-parse", "--path-format=absolute", "--git-common-dir", "HEAD")
            actual_dir, actual_head = os.fsdecode(registration).rstrip("\n").rsplit("\n", 1)
            if actual_dir != common_dir or actual_head != head:
                raise ValueError("worktree identity changed")
            changes = [entry[:2] for entry in git(
                path, deadline, "status", "--porcelain=v1", "-z", "--no-renames",
                "--untracked-files=normal", "--ignored=matching", "--ignore-submodules=none",
            ).split(b"\0") if entry]
            evidence.update(tracked=sum(change not in (b"??", b"!!") for change in changes),
                            untracked=changes.count(b"??"), ignored=changes.count(b"!!"))
            if evidence["tracked"] or evidence["untracked"]:
                blocked.add("local_changes")
            if evidence["ignored"]:
                review.add("ignored_files")
            if head not in fetched_refs:
                fetched_refs[head] = os.fsdecode(git(
                    repo, deadline, "for-each-ref", "--count=1", "--contains", head,
                    "--format=%(refname)", "refs/remotes/",
                )).strip()
            evidence["remote_tracking_ref"] = fetched_refs[head] or None
            if not fetched_refs[head]:
                blocked.add("head_not_in_remote_tracking_refs")
        except (OSError, ValueError, subprocess.TimeoutExpired):
            review.add("git_evidence_unavailable")
    return blocked, review, evidence


def temporaries_evidence(path):
    name = path.name.lower()
    if any(marker in name for marker in BACKUP_MARKERS):
        return {"backup_or_recovery"}, set(), {}
    if name.startswith("tmp_pack_") or name.endswith((".lock", ".pid", ".sock")):
        return {"live_state_or_git_pack"}, set(), {}
    recognized = path.name.startswith(TEMP_PREFIXES) or name.endswith(".tmp")
    return set(), set() if recognized else {"producer_unknown"}, {}


def audit(kind, root, days, budget, keep, only=()):
    deadline = time.monotonic() + budget
    cutoff = time.time() - days * 86400
    active = open_paths(deadline)
    kept = {path.expanduser().resolve() for path in keep}
    kept_ancestors = ancestors(kept | {Path.cwd().resolve()})
    device = None
    if kind == "worktrees":
        items = registered_worktrees(root, deadline)
        repo_info = git(root, deadline, "rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir")
        checkout, common_dir = os.fsdecode(repo_info).rstrip("\n").split("\n", 1)
        checkout = Path(checkout).resolve()
    else:
        items = [{"path": path} for path in sorted(root.iterdir())]
        device = root.stat().st_dev
    selection = {path.expanduser().absolute() for path in only}
    if selection - {record["path"] for record in items}:
        raise ValueError("--only must name an exact path within the audit inventory")

    rows, fetched_refs = [], {}
    for index, record in enumerate(items):
        path = record["path"]
        if selection and path not in selection:
            continue
        blocked, review, evidence = set(), set(), {}
        try:
            physical = path.resolve()
        except (OSError, RuntimeError):
            physical = None
        if physical != path:
            blocked.add("indirect_path")
        elif time.monotonic() >= deadline:
            review.add("audit_budget_exhausted")
        elif kind == "worktrees":
            if index == 0:
                blocked.add("primary_worktree")
            else:
                blocked, review, evidence = worktree_evidence(record, root, common_dir, deadline, fetched_refs)
                if path == checkout:
                    blocked.add("selected_worktree")
        else:
            blocked, review, evidence = temporaries_evidence(path)

        if physical is not None and (physical in kept_ancestors or any(parent in kept for parent in physical.parents)):
            blocked.add("keep_path")
        if active is None:
            review.add("open_files_unconfirmed")
        elif physical in active:
            blocked.add("open_or_in_use")

        allocated, newest = None, None
        if "indirect_path" not in blocked and "prunable" not in blocked and time.monotonic() < deadline:
            try:
                allocated, newest, flags, observed_identity = measure(path, deadline, device)
                evidence["file_identity"] = ":".join(map(str, observed_identity))
                if kind == "worktrees":
                    flags.discard("git_metadata")
                blocked.update(flags & {"git_metadata", "nested_git_metadata", "other_owner",
                                        "different_volume", "special_file_or_placeholder"})
                review.update(flags - blocked)
                if newest > cutoff:
                    blocked.add("recent_activity")
            except (OSError, ValueError):
                review.add("size_unavailable")
        elif not blocked:
            review.add("size_unavailable")

        rows.append(dict(path=str(path), status="protected" if blocked else "review" if review else "candidate",
                         reasons=sorted(blocked | review), allocated_file_bytes=allocated,
                         newest_activity=datetime.fromtimestamp(newest, timezone.utc).isoformat() if newest else None,
                         **evidence))

    rows.sort(key=lambda row: (row["status"] != "candidate", -(row["allocated_file_bytes"] or 0), row["path"]))
    return dict(root=str(root), open_file_inventory="visible_to_current_user" if active is not None else "unconfirmed",
                counts={status: sum(row["status"] == status for row in rows)
                        for status in ("candidate", "review", "protected")}, items=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("worktrees", "temporaries"))
    parser.add_argument("root", type=Path, help="repository or explicitly selected temporary directory")
    parser.add_argument("--min-age-days", type=int, default=7)
    parser.add_argument("--budget-seconds", type=int, default=90)
    parser.add_argument("--keep", type=Path, action="append", default=[], metavar="PATH")
    parser.add_argument("--only", type=Path, action="append", default=[], metavar="PATH")
    args = parser.parse_args()
    if min(args.min_age_days, args.budget_seconds) < 1:
        parser.error("choose a positive age and audit budget")
    try:
        root = args.root.expanduser().resolve(strict=True)
        if not root.is_dir():
            parser.error("expected a directory")
        if args.kind == "temporaries":
            standard = {Path(tempfile.gettempdir()).resolve(), Path("/tmp").resolve(), Path("/var/tmp").resolve()}
            if root not in standard and root.name.lower() not in ("tmp", ".tmp", "temp", "temporaryitems"):
                parser.error("choose the system temporary directory or a named tmp directory")
        result = audit(args.kind, root, args.min_age_days, args.budget_seconds, args.keep, args.only)
        print(json.dumps(result, indent=2))
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
