"""Read-only tests of app attribution, privacy, APFS and file search on a synthetic tree."""
import json
import os
from pathlib import Path
import plistlib
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1]/"scripts"
sys.path.insert(0, str(SCRIPTS))
from app_audit import residues, startup
from duplicates import scan
from search import search


class MaintenanceChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()

    def test_residue_coverage(self):
        from app_audit import USER, SYSTEM
        for base, locations in [(self.root/"user", USER), (self.root/"system", SYSTEM)]:
            for loc in locations:
                p = base/loc/"com.example.One"
                p.mkdir(parents=True)
                (base/loc/"com.example.OnePlus").touch()
        r = residues("com.example.One", "One", self.root/"user", self.root/"system")
        self.assertEqual(len(r["matches"]), 2*(len(USER)+len(SYSTEM)))
        for m in r["matches"]:
            self.assertEqual(m["match"], "exact_bundle_name" if m["path"].endswith("One") else "name_match_only")
            self.assertEqual(m["shared"], m["category"]=="Group Containers")
        with self.assertRaises(ValueError):
            residues("*","",self.root,self.root)

    def test_startup_privacy(self):
        folder = self.root/"LaunchAgents"
        folder.mkdir()
        p = {"Label":"fixture.label","Program":"/bin/sh","ProgramArguments":["ignored","test-secret"]}
        (folder/"one.plist").write_bytes(plistlib.dumps(p,fmt=plistlib.FMT_BINARY))
        (folder/"bad.plist").write_bytes(b"not plist")
        r = startup(self.root,self.root/"other")
        self.assertEqual(len(r["errors"]),1)
        self.assertEqual(r["entries"][0]["executable_status"],"present")
        self.assertNotIn("test-secret",json.dumps(r))

    def test_clones_hardlinks_and_false_positive(self):
        a = self.root/"original"
        a.write_bytes(os.urandom(65536)+b"a")
        copy = self.root/"clone"
        subprocess.run(["/bin/cp","-c",a,copy],check=True)
        os.link(a,self.root/"hard")
        (self.root/"different").write_bytes(a.read_bytes()[:-1]+b"b")
        (self.root/"symlink").symlink_to(a)
        g = scan(self.root,1)["groups"]
        self.assertEqual(len(g),1)
        self.assertEqual(len(g[0]["paths"]),2)
        self.assertIn(str(copy),g[0]["paths"])
        self.assertNotIn(str(self.root/"different"),g[0]["paths"])
        self.assertEqual(set(g[0]["storage_by_path"]),set(g[0]["paths"]))
        flags = list(g[0]["storage_by_path"].values())
        if all(flags):
            self.assertTrue(all(s["may_share_blocks"] for s in flags))

    def test_unicode_future_file(self):
        p=self.root/"caffè"
        p.touch()
        os.utime(p,(2000000000,2000000000))
        self.assertEqual(search(self.root,"CAFFE\u0300",0,0,1)["matches"],1)
        self.assertEqual(search(self.root,"CAFFE\u0300",0,1,1)["matches"],0)


if __name__=="__main__":
    unittest.main()
