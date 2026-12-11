"""Opt-in macOS end-to-end test. Creates its own files under the specified home directory."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def main(folder):
    with tempfile.TemporaryDirectory(dir=folder, prefix="mds-fixture-") as tmp:
        root=Path(tmp)
        binary=root/"trash-tool"
        src=Path(__file__).resolve().parents[1]/"scripts/trash.swift"
        subprocess.run(["swiftc",str(src),"-o",str(binary)],check=True)

        def run(*args, reject=False):
            proc=subprocess.run([binary,*map(str,args)],capture_output=True,text=True)
            if (proc.returncode == 0) == reject:
                raise AssertionError((args[0],proc.stderr))
            return proc.stdout.strip()

        a,b,c=[root/n for n in ("copy","keep","near")]
        a.write_bytes(os.urandom(131072))
        b.write_bytes(a.read_bytes())
        c.write_bytes(a.read_bytes()[:-1]+bytes([a.read_bytes()[-1]^1]))
        original=hashlib.sha256(a.read_bytes()).digest()
        for sub in [".ssh",".aws",".codex",".env.test","Example.app","photos.photoslibrary",".git"]:
            d=root/sub
            d.mkdir()
            p=d/"file"
            p.touch()
            run("preview",p,reject=True)
            p.unlink()
            d.rmdir()
        os.link(a,root/"alias")
        approved=run("preview",a)
        run("trash",root/"alias",approved,reject=True)
        run("trash-duplicate",a,approved,root/"alias",reject=True)
        run("trash-duplicate",a,approved,c,reject=True)
        with a.open("rb"):
            run("trash",a,approved,reject=True)
        receipt=json.loads(run("trash-duplicate",a,approved,b))
        try:
            assert not a.exists() and b.is_file()
            run("restore",receipt["trashed"],receipt["token"],b,reject=True)
        finally:
            subprocess.run([sys.executable, src.parent/"mds", "restore-receipt", receipt["receipt"]], check=True, stdout=subprocess.DEVNULL)
        assert hashlib.sha256(a.read_bytes()).digest()==original
        Path(receipt["receipt"]).unlink()
        print("PASS protected paths, path-bound token, same inode, near duplicate, open file, Trash, restore conflict, content hash")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture_parent",type=Path)
    main(parser.parse_args().fixture_parent.resolve(strict=True))
