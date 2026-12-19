import copy
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import upstream_monitor as mon

PIN, HEAD, TREE, LICENSE = (x * 40 for x in "abcd")
SAMPLE = dict(source="org/project", upstreamCommit=PIN, changes=None,
              monitor=dict(repositoryId=12, upstreamPath="skills/a", upstreamTree=TREE,
                           licensePath="LICENSE", licenseHash=LICENSE,
                           trackingMode="weekly", adaptationType="adapted"))


class Fake:
    def __init__(self):
        self.info = {"id": 12, "full_name": "org/project", "private": False}
        self.base = {"skills/a": ("040000", TREE), "LICENSE": ("100644", LICENSE),
                     "skills/a/SKILL.md": ("100644", "1" * 40)}
        self.now = self.base.copy()
        self.head = HEAD
        self.requests = []

    def get(self, endpoint):
        self.requests.append(endpoint)
        return self.info if endpoint == "org/project" else {"sha": self.head}

    def tree(self, repo, commit):
        self.requests.append(commit)
        return self.base if commit == PIN else self.now

    def text(self, repo, oid):
        return "ask for consent" if oid == "1" * 40 else "install paid tool https://external.test"


class MonitorTest(unittest.TestCase):
    def setUp(self):
        self.api = Fake()
        self.rows = {"example": copy.deepcopy(SAMPLE)}

    def item(self):
        return next(mon.scan(self.rows, self.api))

    def test_group_shared_path_and_ignore_unrelated_head(self):
        self.rows["another"] = SAMPLE
        self.api.now["other"] = ("100644", "f" * 40)
        report = list(mon.scan(self.rows, self.api))
        self.assertEqual(len(report), 1)
        self.assertEqual(len(report[0]["skills"]), 2)
        self.assertEqual(report[0]["status"], "unchanged")
        self.assertNotIn(PIN, self.api.requests)

    def test_dedup_without_losing_new_revisions(self):
        state = {}
        self.api.now["skills/a"] = ("040000", "e" * 40)
        self.api.now["skills/a/SKILL.md"] = ("100644", "2" * 40)
        def run():
            return mon.make_report([self.item()], state, "weekly", 4, "now")["items"][0]
        a = run()
        self.assertTrue(a["new"])
        self.assertEqual(a["status"], "document")
        self.assertEqual(a["flags"], ["consent", "cost", "execution", "new domain"])
        self.api.head = "f" * 40
        self.assertFalse(run()["new"])
        state["dismissed"] = {a["key"]: a["fingerprint"]}
        self.assertTrue(run()["dismissed"])
        self.api.now["skills/a"] = ("040000", "3" * 40)
        b = run()
        self.assertTrue(b["new"])
        self.assertFalse(b["dismissed"])

    def test_license_independent_of_directory(self):
        self.api.now.pop("LICENSE")
        i = self.item()
        self.assertEqual(i["status"], "unchanged")
        self.assertEqual(mon.priority(i), 0)
        self.api.now["LICENSE"] = ("100644", "a" * 40)
        self.assertIn("license changed", self.item()["flags"])

    def test_no_active_content_in_report(self):
        self.api.now["skills/a"] = ("040000", "e" * 40)
        self.api.now["skills/a/<img>"] = ("120000", "f" * 40)
        self.api.now["skills/a/tool.py"] = ("100644", "e" * 40)
        item = self.item()
        self.assertEqual(item["status"], "support")
        self.assertEqual(mon.priority(item), 0)
        self.assertEqual(len(item["files"]), 2)
        self.assertNotIn("<img>", mon.markdown(mon.make_report([item], {}, "weekly", 1, "now")))

    def test_missing_and_identity(self):
        self.api.now.pop("skills/a/SKILL.md")
        self.assertEqual(self.item()["status"], "missing")
        for change in ({"id": 18}, {"full_name": "other/project"}, {"private": True}):
            self.api = Fake()
            self.api.info.update(change)
            self.assertEqual(self.item()["status"], "unknown")
            self.assertEqual(len(self.api.requests), 1)

    def test_unverified_never_auto_adopted(self):
        self.rows["example"]["monitor"].update(repositoryId=None, upstreamTree=None,
                                                 licenseHash=None, adaptationType="unverified")
        self.assertEqual(self.item()["status"], "unknown")

    def test_no_network_for_invalid_source(self):
        for field, value in (("upstreamPath", "../a"), ("licensePath", "/tmp/file"),
                             ("repositoryId", True), ("upstreamTree", "main")):
            row = copy.deepcopy(SAMPLE)
            row["monitor"][field] = value
            with self.assertRaises(ValueError):
                list(mon.scan({"task": row}, self.api))
        with self.assertRaises(ValueError):
            list(mon.scan({"task": dict(SAMPLE, source="org/repo?x")}, self.api))
        self.assertEqual(self.api.requests, [])

    def test_truncation_and_budget(self):
        with patch.object(mon.Github, "get", return_value={"truncated": True, "tree": []}):
            with self.assertRaises(mon.Unavailable):
                mon.Github().tree("org/project", PIN)
        self.assertEqual(next(mon.scan(self.rows, mon.Github(0)))["status"], "unknown")

    def test_daily_scope(self):
        daily = copy.deepcopy(SAMPLE)
        daily["monitor"]["trackingMode"] = "daily"
        self.rows["priority"] = daily
        self.assertEqual(list(next(mon.scan(self.rows, self.api, True))["skills"]), ["priority"])

    def test_live_ledger_shape_offline(self):
        root = Path(__file__).resolve().parents[3]
        rows = json.loads((root / "data/source-credits.json").read_text())["imports"]
        self.assertTrue(any(x.get("monitor") for x in rows.values()))
        for sid, row in rows.items():
            mon.validate_tracking(sid, row)


if __name__ == "__main__":
    unittest.main()
