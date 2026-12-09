"""Measure local CLI latency on 4,004 synthetic files. Run with python3 tests/benchmark.py."""
import json
import os
from pathlib import Path
import shutil
import statistics
import subprocess
import sys
import tempfile
import time

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"


def main():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        for i in range(40):
            folder = root / str(i)
            folder.mkdir()
            for j in range(100):
                (folder / f"item-{j:03}").write_bytes(os.urandom(512))
        for i in range(4):
            (root / f"dup-{i}").write_bytes(b"k" * 32768)
        commands = {
            "search": [sys.executable, SCRIPTS/"mds","search",root,"--name","dup-"],
            "duplicates": [sys.executable, SCRIPTS/"mds","duplicates",root,"--min-bytes","32768"],
            "survey": [sys.executable, SCRIPTS/"mds","survey",root],
        }
        if shutil.which("mo"):
            commands["mole-analyze"] = ["mo","analyze","--json",root]
        for name, argv in commands.items():
            times = []
            for repeat in range(3):
                start = time.perf_counter()
                data = json.loads(subprocess.check_output(argv))
                times.append(1000 * (time.perf_counter() - start))
            if name == "search":
                assert data["matches"] == 4
            elif name == "duplicates":
                assert len(data["groups"]) == 1 and len(data["groups"][0]["paths"]) == 4
            elif name == "survey":
                assert len(data["largest"]) == 20
            elif name == "mole-analyze":
                assert data["entries"]
            print(f"{name}: {statistics.median(times):.1f} ms (median of three)")


if __name__ == "__main__":
    main()
