"""Read-only macOS app residue and startup inventory. All paths are observations."""
import argparse
import json
import os
from pathlib import Path
import plistlib
import re
import subprocess

COMMON = ("Application Support", "Caches", "Preferences", "Logs", "LaunchAgents",
          "Internet Plug-Ins", "PreferencePanes", "QuickLook", "Services", "Spotlight")
USER = COMMON + ("Containers", "Group Containers", "Application Scripts", "HTTPStorages",
                 "WebKit", "Saved Application State", "Cookies", "SyncedPreferences",
                 "Input Methods", "Screen Savers", "Preferences/ByHost", "Application Support/CrashReporter")
SYSTEM = COMMON + ("LaunchDaemons", "PrivilegedHelperTools", "Frameworks",
                   "Extensions", "SystemExtensions", "Audio/Plug-Ins/Components", "Receipts")


def children(folder, errors):
    try:
        if folder.is_symlink():
            errors.append({"path": str(folder), "reason": "symlink"})
            return []
        return sorted(folder.iterdir())
    except FileNotFoundError:
        return []
    except OSError as exc:
        errors.append({"path": str(folder), "reason": str(exc)})
        return []


def read_plist(path):
    if path.is_symlink() or path.stat().st_size > 4 * 1024 * 1024:
        raise ValueError("indirect or oversized plist")
    with path.open("rb") as stream:
        value = plistlib.load(stream)
    if not isinstance(value, dict):
        raise ValueError("expected plist dictionary")
    return value


def residues(bundle, name, user_library, system_library):
    if not re.fullmatch(r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", bundle):
        raise ValueError("expected a literal bundle identifier")
    matches, errors = [], []
    ident = bundle.casefold()
    exact = {ident + ext for ext in ("", ".plist", ".savedstate", ".shipit", ".binarycookies")}
    for base, locations in ((user_library, USER), (system_library, SYSTEM)):
        for category in locations:
            for path in children(base / category, errors):
                key = path.name.casefold()
                if key in exact:
                    reason = "exact_bundle_name"
                elif ident in key or (name and name.casefold() in key):
                    reason = "name_match_only"
                else:
                    continue
                matches.append(dict(path=str(path), match=reason, category=category,
                                    shared=category == "Group Containers", symlink=path.is_symlink()))
    return dict(bundle_id=bundle, matches=matches, errors=errors)


def startup(user_library, system_library):
    entries, errors = [], []
    for directory, domain in ((user_library/"LaunchAgents", f"gui/{os.getuid()}"),
                              (system_library/"LaunchAgents", f"gui/{os.getuid()}"),
                              (system_library/"LaunchDaemons", "system")):
        for path in children(directory, errors):
            if path.suffix != ".plist":
                continue
            try:
                data = read_plist(path)
                argv = data.get("ProgramArguments")
                exe = data.get("Program") or (argv[0] if isinstance(argv,list) and argv else None)
                label = data.get("Label")
                if not isinstance(label, str) or not label:
                    raise ValueError("missing label")
                status = "unknown"
                if isinstance(exe,str) and os.path.isabs(exe):
                    try:
                        os.stat(exe)
                        status = "present"
                    except FileNotFoundError:
                        status = "missing"
                    except OSError:
                        pass
                entries.append(dict(path=str(path), domain=domain, label=label,
                                    executable=exe, executable_status=status,
                                    run_at_load=data.get("RunAtLoad"), disabled_in_plist=data.get("Disabled")))
            except (ValueError, OSError, plistlib.InvalidFileException, OverflowError) as exc:
                errors.append(dict(path=str(path), reason=str(exc)))
    return dict(entries=entries, errors=errors)


def command(argv, seconds=8):
    try:
        result = subprocess.run(argv, capture_output=True, timeout=seconds)
        return result.returncode, result.stdout
    except (OSError, subprocess.TimeoutExpired):
        return None, b""


def runtime_status(report):
    for item in report["entries"]:
        code, _ = command(["/bin/launchctl", "print", item["domain"] + "/" + item["label"]], 2)
        item["service_status"] = "loaded" if code == 0 else "unconfirmed"
    code, raw = command(["/usr/bin/sfltool", "dumpbtm"])
    fields = {"Name", "Identifier", "Type", "Disposition", "Parent Identifier"}
    records = []
    record = {}
    for line in raw.decode(errors="replace").splitlines():
        if re.match(r"^\s*#\d+:", line):
            if record:
                records.append(record)
            record = {}
        elif ":" in line:
            key, val = line.strip().split(":", 1)
            if key in fields:
                record[key] = val.strip()
    if record:
        records.append(record)
    report["background_items"] = records
    report["background_inventory"] = "observed" if code == 0 and records else "unconfirmed"


def spotlight(report, library):
    ident = report["bundle_id"]
    # Bundle IDs are validated before interpolation into the metadata predicate.
    code, output = command(["/usr/bin/mdfind", "-0", "-onlyin", str(library),
                            "kMDItemFSName == '*" + ident + "*'cd"])
    paths = [os.fsdecode(p) for p in output.split(b"\0") if p]
    seen = {m["path"] for m in report["matches"]}
    for path in paths:
        if path not in seen:
            report["matches"].append(dict(path=path, match="spotlight_name_only"))
    report["spotlight_status"] = "matches" if code == 0 and paths else "unconfirmed"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("startup").add_argument("--live", action="store_true")
    app = sub.add_parser("residues")
    pick = app.add_mutually_exclusive_group(required=True)
    pick.add_argument("--app", type=Path)
    pick.add_argument("--bundle-id")
    app.add_argument("--spotlight", action="store_true")
    app.add_argument("--name", default="")
    args = parser.parse_args()
    roots = (Path.home()/"Library", Path("/Library"))
    if args.action == "startup":
        result = startup(*roots)
        if args.live:
            runtime_status(result)
    else:
        ident, name = args.bundle_id, args.name
        if args.app:
            data = read_plist(args.app/"Contents/Info.plist")
            ident = data.get("CFBundleIdentifier", "")
            name = name or args.app.stem
        result = residues(ident,name,*roots)
        if args.spotlight:
            spotlight(result, roots[0])
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
