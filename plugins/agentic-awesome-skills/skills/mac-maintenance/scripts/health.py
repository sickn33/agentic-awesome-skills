"""Bounded read-only disk and system measurements for the requested local volume."""
import argparse
import datetime
import json
import os
from pathlib import Path
import plistlib
import subprocess
import time


def read(argv):
    try:
        p = subprocess.run(argv, capture_output=True, timeout=6)
        if p.returncode == 0:
            return p.stdout, None
        return b"", f"exit {p.returncode}"
    except (OSError, subprocess.TimeoutExpired) as exc:
        return b"", str(exc)


def sample(root):
    fs = os.statvfs(root)
    output, error = read(["/usr/bin/memory_pressure", "-Q"])
    return dict(time=datetime.datetime.now().astimezone().isoformat(),
                available_bytes=fs.f_bavail*fs.f_frsize, load_averages=os.getloadavg(),
                memory_pressure=output.decode(errors="replace").strip() or None, memory_probe_error=error)


def report(root, interval):
    mount = root
    while not os.path.ismount(mount) and mount != mount.parent:
        mount = mount.parent
    # Ask df for the backing device: APFS firmlinks can cross devices even
    # when the visible mountpoint is the system root.
    df, _ = read(["/bin/df", "-P", str(root)])
    rows = df.splitlines()
    device = os.fsdecode(rows[-1].split()[0]) if len(rows) >= 2 else str(mount)
    raw, info_error = read(["/usr/sbin/diskutil", "info", "-plist", device])
    volume = {}
    if raw:
        try:
            metadata = plistlib.loads(raw)
            keys = ("MountPoint", "FilesystemType", "DeviceIdentifier", "ReadOnlyVolume",
                    "Internal", "SolidState", "VolumeTotalSpace")
            volume = {key: metadata[key] for key in keys if key in metadata}
        except (ValueError, plistlib.InvalidFileException):
            info_error = "Malformed diskutil output"
    raw, snapshot_error=read(["/usr/bin/tmutil","listlocalsnapshots",volume.get("MountPoint",str(mount))])
    samples=[sample(root)]
    if interval:
        time.sleep(interval)
        samples.append(sample(root))
    return dict(path=str(root), volume=volume, volume_error=info_error,
                snapshots=raw.decode(errors="replace").splitlines() if raw else None,
                snapshot_error=snapshot_error, samples=samples)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root",type=Path)
    parser.add_argument("--interval",type=int,choices=range(0,11),default=1)
    args=parser.parse_args()
    print(json.dumps(report(args.root.expanduser().resolve(strict=True),args.interval),indent=2))
