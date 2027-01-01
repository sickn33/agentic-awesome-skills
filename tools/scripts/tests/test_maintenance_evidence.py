"""Offline cost and evidence boundaries."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import exa_monthly_budget as budget
import maintenance_evidence as evidence


class EvidenceTests(unittest.TestCase):
    def allowance(self, count=5, requested="100", attempt=1, workflow="exa-radar.yml"):
        rows = [dict(id=i, head_branch="main", created_at="2027-01-03T08:00:00Z",
                     path=".github/workflows/" + workflow, run_attempt=1) for i in range(count)]
        return budget.allowance(workflow, requested, 0, attempt, "2027-01",
                                dict(total_count=count, workflow_runs=rows))

    def test_including_manual_runs(self):
        self.assertEqual(self.allowance(), "50.00")
        self.assertEqual(self.allowance(workflow="upstream-monitor.yml"), "9.00")
        self.assertEqual(self.allowance(requested="0.35"), "0.35")
        for value in ("0", "-1", "NaN", "Infinity"):
            self.assertEqual(self.allowance(requested=value), "0")
        self.assertEqual(self.allowance(count=6), "0")
        self.assertEqual(self.allowance(attempt=2), "0")
        self.assertEqual(self.allowance(count=0), "0")
        self.assertLessEqual(5 * sum(map(float, budget.LIMITS.values())), 295)

    def test_fresh_pair_only(self):
        day = "2027-01-03"
        runs = dict(workflow_runs=[dict(created_at=day + "T08:00:00Z")])
        def total(receipt):
            return sum(budget.daily_share(w, day, receipt, runs) for w in budget.LIMITS)
        for grant in ["", "2027-01-02:5900", day + ":NaN", day + ":-1", day + ":0"]:
            self.assertEqual(total(grant), 0)
        self.assertEqual(total(day + ":9999"), 59)
        self.assertEqual(total(day + ":2500"), 25)
        runs["workflow_runs"] *= 2
        self.assertEqual(total(day + ":5900"), 0)

    def test_no_paid_project(self):
        for plan in ("free_extended", "free", "launch", "scale", None):
            args = ("test", "org", [dict(id="org", plan=plan)],
                    dict(id="test", org_id="org", name="aas-maintenance-evidence"))
            if plan in ("free_extended", "free"):
                evidence.free_project(*args)
            else:
                with self.assertRaises(ValueError):
                    evidence.free_project(*args)
        with self.assertRaises(ValueError):
            evidence.free_project("test", "other", *args[2:])

    def test_no_excerpts_or_urls(self):
        sample = dict(telemetry=dict(exaEnabled=True), queue=[], anomalies=[], held=[])
        sample["queue"].append(dict(skillIds=["a", "../a"], priority=1, fingerprint="opaque",
                                    diffExcerpt="secret", url="https://invalid.example"))
        rows = evidence.normalize("upstream-monitor", sample)
        self.assertEqual(rows[0]["skills"], ["a"])
        for text in ("secret", "opaque", "https:"):
            self.assertNotIn(text, str(rows))
        sample["telemetry"]["exaEnabled"] = False
        with self.assertRaises(ValueError):
            evidence.normalize("upstream-monitor", sample)

    def test_fork_and_bad_digest(self):
        run = dict(id=45, head_repository=dict(full_name="another/repo"), head_branch="main",
                   conclusion="success", event="schedule", path=".github/workflows/exa-radar.yml",
                   head_sha="a" * 40)
        with patch.object(evidence, "gh") as gh:
            with self.assertRaises(ValueError):
                evidence.artifact("exa-radar", run)
            gh.assert_not_called()
            run["head_repository"]["full_name"] = evidence.REPO
            gh.side_effect = [evidence.json.dumps(dict(artifacts=[dict(name="exa-radar-45",
                expired=False, id=1, size_in_bytes=10, workflow_run=run, digest="bad")])), b"altered"]
            with self.assertRaises(ValueError):
                evidence.artifact("exa-radar", run)


if __name__ == "__main__":
    unittest.main()
