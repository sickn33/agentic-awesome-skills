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


class Fake(mon.Github):
    def __init__(self):
        self.info = {"id": 12, "full_name": "org/project", "private": False}
        self.base = {"skills/a": ("040000", TREE), "LICENSE": ("100644", LICENSE),
                     "skills/a/SKILL.md": ("100644", "1" * 40)}
        self.now = self.base.copy()
        self.head = HEAD
        self.requests = []

    def query(self, fields):
        self.requests.append(fields)
        if "databaseId" in fields[0]:
            return {"r0": dict(databaseId=self.info["id"], nameWithOwner=self.info["full_name"],
                               isPrivate=self.info["private"], defaultBranchRef={"target": {"oid": self.head}})}
        import re
        result = {}
        for key, head, path in re.findall(r'(p\d+):object\(expression:"(\w+):([^"]*)"', fields[0]):
            assert head == self.head
            node = self.now.get(path or ".")
            result[key] = ({"oid": node[1], "__typename": "Tree" if node[0] == "040000" else "Blob"}
                           if node else None)
        return {"r0": result}

    def tree(self, repo, commit, *, root=False):
        self.requests.append(commit)
        return self.base if commit == PIN else self.now

    def documents(self, keys):
        return {key: ("ask for consent" if key[1] == "1" * 40 else "install paid tool https://external.test")
                for key in keys}


class MonitorTest(unittest.TestCase):
    def setUp(self):
        self.api = Fake()
        self.rows = {"example": copy.deepcopy(SAMPLE)}

    def item(self):
        return next(mon.scan(self.rows, self.api))

    def test_web_pending_without_network(self):
        tracking = dict(watch="web", url="https://docs.example.org/page?a=1",
                        trackingMode="weekly", adaptationType="derived")
        row = dict(source="Published guide", changes=None, monitor=tracking)
        item = next(mon.scan({"example": row}, object()))
        self.assertEqual(item["status"], "web_pending")
        self.assertEqual(item["fingerprint"], mon.fingerprint(tracking["url"], None, "web_pending"))
        self.assertTrue(item["skills"]["example"]["observationOnly"])
        self.assertEqual(mon.priority(item), 3)
        tracking.update(contentHash="a" * 64, evidence="attribution", metadataHash="b" * 64)
        item = next(mon.scan({"example": row}, object()))
        self.assertEqual(item["baseDigest"], "a" * 64)
        self.assertFalse(item["skills"]["example"]["observationOnly"])
        for invalid in (dict(contentHash="A"*64), dict(contentHash=False), dict(metadataHash=None),
                        dict(evidence="self"), dict(extra=True), dict(trackingMode="daily"),
                        dict(adaptationType="active")):
            with self.assertRaises(ValueError):
                mon.validate_tracking("example", dict(row, monitor=dict(tracking, **invalid)))
        for sid, source in [("../task", "ok"), ("task", "  "), ("task", None)]:
            with self.assertRaises(ValueError):
                mon.validate_tracking(sid, dict(row, source=source))

    def test_web_rejects_nonpublic_or_malformed_urls(self):
        for url in ("http://example.org", "data:text/html,test", "javascript:alert(1)",
                    "https://localhost", "https://x.localhost", "https://foo.local", "https://dev.internal",
                    "https://127.0.0.1", "https://127.1", "https://2130706433", "https://[::1]",
                    "https://169.254.169.254", "https://10.1.2.3", "https://8.8.8.8", "https://[invalid",
                    "https://x@example.org", "https://example.org:65536", "https://example.org\\@test.net",
                    "https://bad-.org", "https://a..org", "https://a.org/\n", "https://a.org/a b",
                    "https://example.org/" + "a"*500, None):
            with self.subTest(url=url), self.assertRaises(ValueError):
                mon.validate_tracking("example", dict(source="docs", monitor=dict(
                    watch="web", trackingMode="weekly", adaptationType="mirror", url=url)))

    def test_non_upstream_classification_and_drift(self):
        from sync_source_credits import import_text, load_ledger, provenance_hash, refresh_imports
        meta = {"source": "self"}
        entry = dict(kind="self", metadataHash=provenance_hash(meta), reason="Original guide")
        native = {"retired": entry, "original": entry}
        mon.validate_non_upstream(native, self.rows)
        for sid, row in [("example", entry), ("../bad", entry), ("bad_id", entry),
                         ("task", dict(entry, metadataHash="X"*64)), ("task", dict(entry, kind="web")),
                         ("task", dict(entry, reason="x"*241)), ("task", dict(entry, reason="\n")),
                         ("task", dict(entry, extra=1))]:
            with self.assertRaises(ValueError):
                mon.validate_non_upstream({sid: row}, self.rows)
        paths = b"skills/example/SKILL.md\0skills/original/SKILL.md\0skills/gap/SKILL.md\0"
        with patch("subprocess.check_output", return_value=paths):
            result = mon.inventory(dict(self.rows, old=SAMPLE), Path("."), native)
        self.assertEqual(result, dict(catalog=3, enrolled=1, native=1, accounted=2,
                                      retired=["old"], retiredNonUpstream=["retired"], nativeByKind={"self": 1},
                                      untracked=["gap"]))
        ledger = dict(schemaVersion=1, sections=dict(official="", community=""), nonUpstream=native)
        output = import_text(ledger, {})
        self.assertLess(output.index('"original"'), output.index('"retired"'))
        self.assertEqual(import_text(load_ledger(output), {}), output)
        self.assertEqual(refresh_imports({}, [("original", meta)], {}, native), {})
        with self.assertRaises(ValueError):
            refresh_imports({}, [("original", {"source": "community"})], {}, native)

    def test_compare_url_and_github_budget(self):
        self.api.now.pop("LICENSE")
        report = mon.make_report([self.item()], {}, "weekly", 1, "now", 60)
        url = f"https://github.com/org/project/compare/{PIN}...{HEAD}"
        self.assertEqual(json.loads(json.dumps(report))["items"][0]["compareUrl"], url)
        self.assertIn(f"[compare]({url})", mon.markdown(report))
        self.assertEqual(report["metrics"]["githubBudget"], 60)
        self.assertEqual(mon.Github().budget, 1400)
        self.api.head = PIN
        self.assertNotIn("compareUrl", self.item())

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

    def test_rejected_tree_is_scoped_to_every_skill_and_license(self):
        state = {}
        self.api.now["skills/a"] = ("040000", "e" * 40)
        self.api.now["skills/a/SKILL.md"] = ("100644", "2" * 40)
        self.rows["another"] = copy.deepcopy(SAMPLE)
        tracking = self.rows["example"]["monitor"]
        tracking.update(rejectedCommit=HEAD, rejectedTree="e" * 40, rejectedLicenseHash=LICENSE,
                        rejectedAt="2026-12-31", holdReason="Local\ncopy\x1b only")
        self.assertEqual(self.item()["status"], "document")
        self.rows["another"]["monitor"] = dict(tracking, holdReason="Keep pin", rejectedTree=TREE)
        self.assertEqual(self.item()["status"], "document")
        self.rows["another"]["monitor"]["rejectedTree"] = "e" * 40

        def run():
            return mon.make_report([self.item()], state, "weekly", 4, "now")

        report = run()
        held = report["items"][0]
        self.assertEqual((held["status"], held["priority"]), ("held", 3))
        self.assertEqual(held["holdReasons"], ["Keep pin", "Local copy only"])
        self.assertEqual(report["metrics"]["status"], {"held": 2})
        self.assertEqual(report["metrics"]["newFindings"], 0)
        self.assertIn("Held revisions | 2", mon.markdown(report))
        self.api.head = "f" * 40
        self.assertFalse(run()["items"][0]["new"])
        for path, replacement in (("skills/a", ("040000", "3" * 40)),
                                  ("LICENSE", ("100644", "4" * 40)), ("LICENSE", None)):
            previous = self.api.now.pop(path)
            if replacement:
                self.api.now[path] = replacement
            active = run()["items"][0]
            self.assertEqual(active["status"], "document")
            self.assertTrue(active["new"])
            self.assertLess(active["priority"], 3)
            self.assertNotIn("holdReasons", active)
            self.assertFalse(run()["items"][0]["new"])
            self.api.now[path] = previous
            self.assertEqual(run()["items"][0]["status"], "held")
        self.api.now.pop("skills/a/SKILL.md")
        self.assertEqual(self.item()["status"], "missing")
        self.api.info["private"] = True
        self.assertEqual(self.item()["status"], "unknown")

    def test_license_only_and_absent_notice_holds_reactivate_on_baseline_return(self):
        t = self.rows["example"]["monitor"]
        t.update(rejectedTree=TREE, rejectedLicenseHash=HEAD, holdReason="Notice changed")
        self.api.now["LICENSE"] = ("100644", HEAD)
        self.assertEqual(self.item()["status"], "held")
        self.api.now["LICENSE"] = self.api.base["LICENSE"]
        item = self.item()
        self.assertEqual(item["status"], "unchanged")
        self.assertLess(mon.priority(item), 3)
        t.pop("rejectedLicenseHash")
        t["licenseHash"] = None
        self.api.now.pop("LICENSE")
        self.assertEqual(self.item()["status"], "held")
        self.api.now["LICENSE"] = self.api.base["LICENSE"]
        self.assertEqual(mon.priority(self.item()), 0)

    def test_commit_only_hold_tracks_heads_even_for_identical_support_changes(self):
        state = {}
        self.rows["example"]["monitor"].update(rejectedCommit=HEAD, holdReason="Support only")
        self.api.now["skills/a"] = ("040000", "e" * 40)
        self.api.now["skills/a/README.md"] = ("100644", "3" * 40)
        for head, expected in ((HEAD, "held"), ("f" * 40, "support"), ("1" * 40, "support")):
            self.api.head = head
            item = mon.make_report([self.item()], state, "weekly", 1, "now")["items"][0]
            self.assertEqual(item["status"], expected)
            self.assertTrue(item["new"])

    def test_invalid_hold_schema_and_ledger_roundtrip(self):
        from sync_source_credits import import_text, load_ledger
        for field in mon.REJECTED_OIDS:
            for value in (None, 42, "a" * 39, "g" * 40, "a" * 41):
                with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                    mon.validate_tracking("example", dict(SAMPLE, monitor=dict(
                        SAMPLE["monitor"], holdReason="Reason", **{field: value})))
            with self.assertRaises(ValueError):
                mon.validate_tracking("example", dict(SAMPLE, monitor=dict(SAMPLE["monitor"], **{field: HEAD})))
        for invalid in [dict(holdReason=x) for x in (False, "", " \n", "\x00", "x"*241)] + [
                dict(rejectedAt=x, holdReason="Reviewed") for x in (1, "2026-02-29", "20261231", "2026-1-1")
        ] + [dict(rejectedAt="2026-12-31")]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                mon.validate_tracking("example", dict(SAMPLE, monitor=dict(SAMPLE["monitor"], **invalid)))
        row = self.rows["example"]
        row.update(license=None, addedOn=None, aasCommit=None, lastVerified=None)
        row["monitor"].update(rejectedTree=TREE, rejectedAt="2026-12-31", holdReason="x"*240)
        text = import_text(dict(schemaVersion=1, sections=dict(official="", community="")), self.rows)
        self.assertEqual(load_ledger(text)["imports"], self.rows)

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
        self.api.now["skills/a"] = ("040000", "f" * 40)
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

    def test_no_daily_priority_tier(self):
        self.rows["another"] = copy.deepcopy(SAMPLE)
        self.assertEqual(set(next(mon.scan(self.rows, self.api))["skills"]), set(self.rows))
        self.rows["another"]["monitor"]["trackingMode"] = "daily"
        with self.assertRaisesRegex(ValueError, "invalid cadence"):
            mon.validate_tracking("another", self.rows["another"])

    def test_one_sunday_schedule_for_all_sources(self):
        import yaml
        root = Path(__file__).resolve().parents[3]
        workflow = (root / ".github/workflows/upstream-monitor.yml").read_text()
        config = yaml.load(workflow, Loader=yaml.BaseLoader)
        self.assertEqual(set(config["on"]), {"schedule", "workflow_dispatch"})
        self.assertEqual(config["on"]["schedule"], [
            {"cron": "17 8 * * 0", "timezone": "Europe/Rome"}
        ])
        self.assertEqual(config["permissions"], {"contents": "read", "actions": "read"})
        job = config["jobs"]["observe"]
        self.assertEqual(job["env"]["SCOPE"], "weekly")
        env = next(step["env"] for step in job["steps"] if "EXA_API_KEY" in step.get("env", {}))
        self.assertEqual([env["EXA_MAX_" + key] for key in ("COST_USD", "SEARCH", "CONTENTS", "SUMMARIES")],
                         ["${{ steps.budget.outputs.amount || '0' }}", "60", "250", "80"])
        self.assertNotIn("github.event.schedule", workflow)

    def test_observation_is_never_an_adoption(self):
        row = self.rows["example"]
        row["upstreamCommit"] = None
        with self.assertRaises(ValueError):
            self.item()
        row["monitor"].update(observedFrom=PIN, licenseHash=None)
        self.api.now.pop("LICENSE")
        item = self.item()
        self.assertEqual(item["status"], "unchanged")
        self.assertEqual(item["flags"], [])
        self.assertIsNone(item["skills"]["example"]["adopted"])
        self.assertEqual(mon.make_report([item], {}, "weekly", 2, "now")["metrics"]["coverage"], {"observed": 1})
        self.api.now["LICENSE"] = ("100644", LICENSE)
        self.assertIn("license changed", self.item()["flags"])

    def test_root_yaml_and_indirect_activity(self):
        row = self.rows["example"]
        row["monitor"].update(upstreamPath=".", entry="skill.yaml")
        self.api.base.update({".": ("040000", TREE), "skill.yaml": ("100644", "1" * 40)})
        self.api.now.update({".": ("040000", "e" * 40), "skill.yaml": ("100644", "2" * 40)})
        self.assertEqual(self.item()["status"], "document")
        row["monitor"]["watch"] = "repository"
        self.assertEqual(self.item()["status"], "project")

    def test_missing_repository_does_not_hide_others(self):
        other = dict(SAMPLE, source="org/unavailable")
        data = {"r0": dict(databaseId=12, nameWithOwner="Org/Project", isPrivate=False,
                           defaultBranchRef={"target": {"oid": HEAD}}), "r1": None}
        with patch.object(self.api, "query", side_effect=[data, {"r0": {
                "p0": {"oid": LICENSE, "__typename": "Blob"}, "p1": {"oid": TREE, "__typename": "Tree"}}}]):
            items = list(mon.scan(dict(self.rows, other=other), self.api))
        self.assertEqual([x["status"] for x in items], ["unchanged", "unknown"])

    def test_fixed_hosted_source_no_credential_forwarding(self):
        row = dict(source=mon.HOSTED["taasky"], upstreamCommit=None, changes=None,
                   monitor=dict(watch="hosted", sha256="a"*64, trackingMode="weekly"))
        with patch("subprocess.run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = b"---\nname: taasky\n---\n200"
            item = next(mon.scan({"taasky": row}, mon.Github()))
            self.assertEqual(item["status"], "document")
            self.assertEqual(set(run.call_args.kwargs["env"]), {"PATH"})
            run.return_value.stdout = b"redirect302"
            self.assertEqual(next(mon.scan({"taasky": row}, mon.Github()))["status"], "unknown")
            row["source"] = "https://example.org"
            with self.assertRaises(ValueError):
                list(mon.scan({"taasky": row}, mon.Github()))
            self.assertEqual(run.call_count, 2)

    def test_batched_unchanged_trees_need_no_rest_reads(self):
        rows = {}
        for i in range(2500):
            row = copy.deepcopy(SAMPLE)
            path = f"skills/task-{i}"
            row["monitor"]["upstreamPath"] = path
            self.api.now[path] = ("040000", TREE)
            rows[f"task-{i}"] = row
        items = list(mon.scan(rows, self.api))
        self.assertEqual(len(items), 2500)
        self.assertTrue(all(i["status"] == "unchanged" for i in items))
        self.assertEqual(len(self.api.requests), 41)

    def test_historical_metadata_drift(self):
        from sync_source_credits import refresh_imports, provenance_hash
        meta = {"source": "community"}
        row = self.rows["example"]
        row.update(license=None, addedOn=None, aasCommit=None, lastVerified=None)
        row["monitor"].update(metadataHash=provenance_hash(meta), evidence="attribution")
        self.assertEqual(refresh_imports(self.rows, [("example", meta)], {}), self.rows)
        for source in ("self", "https://github.com/other/project"):
            with self.assertRaises(ValueError):
                refresh_imports(self.rows, [("example", {"source": source})], {})

    def test_root_comparison_uses_tree_oid_even_if_rest_echoes_commit(self):
        with patch.object(mon.Github, "get", side_effect=[
                {"tree": {"sha": TREE}}, {"truncated": False, "sha": PIN, "tree": []}]) as get:
            tree = mon.Github().tree("org/project", PIN, root=True)
            self.assertEqual(tree["."], ("040000", TREE))
            self.assertIn(TREE, get.call_args.args[0])

    def test_batched_text_only_uses_verified_blobs(self):
        import hashlib
        oid = hashlib.sha1(b"blob 3\0abc").hexdigest()
        keys = [("org/project", oid), ("org/project", PIN)]
        blob = {"object": {"byteSize": 3, "isTruncated": False, "text": "abc"}}
        with patch.object(mon.Github, "query", return_value={"r0": blob, "r1": blob}) as query:
            self.assertEqual(mon.Github().documents(keys), {keys[0]: "abc"})
            self.assertEqual(query.call_count, 1)

    def test_follow_reviewed_move_without_changing_pin(self):
        row = self.rows["example"]
        row["monitor"].update(followPath="new/a", licensePath="skills/a/LICENSE")
        self.api.base["skills/a/LICENSE"] = self.api.base.pop("LICENSE")
        self.api.now = {k.replace("skills/a", "new/a"): v for k, v in self.api.base.items()}
        self.api.now["new/a"] = ("040000", "e" * 40)
        self.api.now["new/a/SKILL.md"] = ("100644", "2" * 40)
        item = self.item()
        self.assertEqual(item["status"], "document")
        self.assertEqual(item["pin"], PIN)
        self.assertEqual([x["path"] for x in item["files"]], ["new/a/SKILL.md"])
        self.assertNotIn("license missing", item["flags"])
        body = mon.markdown(mon.make_report([item], {}, "weekly", 1, "now"))
        self.assertIn(f"{PIN}/skills/a", body)
        self.assertIn(f"{HEAD}/new/a", body)

    def test_returning_historical_path_needs_review(self):
        row = self.rows["example"]
        row["monitor"].update(watch="repository", upstreamPath=".", formerCommit=PIN,
                              formerPath="skills/a/SKILL.md")
        self.api.now["."] = ("040000", TREE)
        item = self.item()
        self.assertEqual(item["restored"], ["example"])
        self.assertEqual(mon.priority(item), 0)
        row["monitor"]["formerPath"] = "../a"
        with self.assertRaises(ValueError):
            self.item()

    def test_catalog_gaps_are_separate_from_retired_rows(self):
        paths = b"skills/task/SKILL.md\0skills/task/inner/SKILL.md\0skills/task/LICENSE\0"
        with patch("subprocess.check_output", return_value=paths):
            result = mon.inventory({"task": SAMPLE, "old": SAMPLE}, Path("."))
        self.assertEqual(result, {"catalog": 2, "enrolled": 1,
                                  "untracked": ["task/inner"], "retired": ["old"]})

    def test_optional_details_failure_does_not_hide_tree_change(self):
        self.api.now["skills/a"] = ("040000", "f" * 40)
        with patch.object(self.api, "tree", side_effect=mon.Unavailable("incomplete tree")):
            item = self.item()
        self.assertEqual(item["status"], "changed")
        self.assertEqual(item["observedTree"], "f" * 40)
        self.assertEqual(mon.priority(item), 0)

    def test_partial_github_response_and_rate_limit(self):
        api = mon.Github()
        with patch("subprocess.run") as run:
            run.return_value.returncode = 1
            run.return_value.stdout = b'{"data":{"r0":null},"errors":[{"type":"NOT_FOUND"}]}'
            self.assertEqual(api.query(["viewer{login}"]), {"r0": None})
            run.return_value.stdout = b'{"errors":[{"type":"RATE_LIMITED"}]}'
            with self.assertRaises(mon.Unavailable):
                api.query(["viewer{login}"])
            self.assertEqual(api.budget, 0)
            with self.assertRaises(mon.Unavailable):
                api.get("org/project")
            self.assertEqual(run.call_count, 2)

    def test_immutable_file_url_and_explicit_repin(self):
        from sync_source_credits import refresh_imports
        row = self.rows["example"]
        row.update(license=None, addedOn=None, aasCommit=None, lastVerified=None)
        url = f"https://github.com/org/project/blob/{PIN}/skills/a/SKILL.md"
        self.assertEqual(refresh_imports(self.rows, [("example", {"source": url})], {}), self.rows)
        for changed in (url.replace("skills/a", "skills/b"), url.replace(PIN, HEAD)):
            with self.assertRaises(ValueError):
                refresh_imports(self.rows, [("example", {"source": changed})], {})

    def test_availability_steady_state_unavailable_is_p3_and_reappearance_alerts(self):
        # Known-unavailable repo in watch="availability" stays quiet at P3 while still 404/private.
        row = self.rows["example"]
        row["upstreamCommit"] = None
        row["monitor"].update(watch="availability", upstreamPath=".", repositoryId=None,
                              upstreamTree=None, licenseHash=None, adaptationType="unverified")
        self.api.info["private"] = True
        item = self.item()
        self.assertEqual(item["status"], "unknown")
        self.assertEqual(item["flags"], ["repository unavailable or renamed"])
        self.assertEqual(mon.priority(item), 3)
        report = mon.make_report([item], {}, "weekly", 1, "now")
        self.assertEqual(report["metrics"]["attention"], 0)
        self.assertEqual(report["metrics"]["newFindings"], 0)
        self.assertEqual(report["metrics"]["status"], {"unknown": 1})
        self.assertNotIn("### org/project", mon.markdown(report))

        # Reappearing online triggers identity unverified -> P0 immediately.
        self.api.info["private"] = False
        returned = self.item()
        self.assertEqual(returned["status"], "unknown")
        self.assertEqual(returned["flags"], ["identity unverified"])
        self.assertEqual(mon.priority(returned), 0)

        # Transient errors remain P0 even for watch="availability".
        self.assertEqual(mon.priority(dict(item, flags=["timeout"])), 0)
        self.assertEqual(mon.priority(dict(item, restored=["example"])), 0)

        # Non-availability watches stay P0 when unavailable.
        self.assertEqual(mon.priority(dict(item, watch="skill")), 0)
        self.assertEqual(mon.priority(dict(item, watch="repository")), 0)

    def test_live_ledger_shape_offline(self):
        root = Path(__file__).resolve().parents[3]
        rows = json.loads((root / "data/source-credits.json").read_text())["imports"]
        self.assertTrue(any(x.get("monitor") for x in rows.values()))
        for sid, row in rows.items():
            mon.validate_tracking(sid, row)


if __name__ == "__main__":
    unittest.main()
