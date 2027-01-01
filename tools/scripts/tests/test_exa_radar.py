"""Offline regression tests for Exa radar, artifact reader and X context."""
from __future__ import annotations

from contextlib import redirect_stdout
from decimal import Decimal
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import exa_client as api
import exa_radar as radar
import exa_radar_report as reader
import exa_x_context as context


def response(results=(), cost=0.001):
    return io.BytesIO(json.dumps(dict(results=results, costDollars=dict(total=cost))).encode())


def capture(func, args):
    out = io.StringIO()
    with redirect_stdout(out):
        func(args)
    return out.getvalue()


class Offline(unittest.TestCase):
    def setUp(self):
        # Even an accidental new Exa() must never escape to the network.
        opener = patch.object(api, "build_opener")
        self.open = opener.start().return_value.open
        self.open.side_effect = AssertionError("Unexpected network request")
        self.addCleanup(opener.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def skill(self, sid, content):
        path = self.root / "skills" / sid / "SKILL.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path


class ClientTests(Offline):
    def test_public_dns_only(self):
        self.assertTrue(api.public_url("https://docs.example.com/a?b=c"))
        for bad in [None, 42, "http://example.com", "https://127.0.0.1", "https://10.0.0.1",
                    "https://[::1]", "https://169.254.169.254", "https://localhost",
                    "https://host.local", "https://user@github.com", "https://example.com:99999",
                    "https://2130706433", "https://0x7f.1", "https://foo.internal", "https://example.com\n",
                    "https://example.com\\fake", "https://example.com/%XY", "https://[bad"]:
            self.assertFalse(api.public_url(bad), bad)
            self.assertEqual(api.safe_link(bad), "")
        self.assertEqual(api.safe_link("https://example.com/a)b"), "https://example.com/a%29b")
        self.assertEqual(api.clean("a\x1b\n\u202eb"), "a b")
        self.assertNotIn("<", api.cell("<script>"))
        self.assertIn(r"\|", api.cell("a|b"))
        self.assertNotIn("@", api.cell("@org"))

    def test_payload_and_upward_reconciliation(self):
        self.open.side_effect = [response([{"url": "https://github.com/x/a"}, {}, 2], 0.045),
                                 response([], 0)]
        c = api.Exa("secret", "0.047")
        self.assertIsInstance(api.build_opener.call_args.args[0], api.NoRedirect)
        self.assertIsNone(api.NoRedirect().redirect_request(None))
        rows = c.search("q", num_results=3, start_published_date="date", include_domains=["github.com"],
                        exclude_domains=["foo.com"], category="news", contents={"highlights": True})
        self.assertEqual(len(rows), 1)
        self.assertEqual(c.spent, Decimal("0.045"))
        c.contents(["http://bad.com", rows[0]["url"]], text=False, highlights=True, summary=True)
        self.assertEqual(c.spent, Decimal("0.047"))
        self.assertEqual(c.reported, Decimal("0.045"))
        self.assertEqual(c.search("denied"), [])
        self.assertTrue(c.budget_blocked)
        self.assertEqual(self.open.call_count, 2)
        search, contents = [call.args[0] for call in self.open.call_args_list]
        self.assertEqual(search.get_header("X-api-key"), "secret")
        self.assertEqual(search.full_url, "https://api.exa.ai/search")
        self.assertEqual(json.loads(search.data), dict(query="q", type="auto", numResults=3,
                         startPublishedDate="date", includeDomains=["github.com"], excludeDomains=["foo.com"],
                         category="news", contents={"highlights": True}))
        self.assertEqual(json.loads(contents.data), dict(urls=["https://github.com/x/a"], text=False,
                         highlights=True, summary=True))

    def test_caps_and_lost_responses_keep_reservations(self):
        self.open.side_effect = [io.BytesIO(b" " * (api.CAPS[k] + 1)) for k in ("search", "contents")]
        c = api.Exa("key", 1)
        c.search("x")
        c.contents(["https://example.com/"])
        self.assertEqual(c.errors, 2)
        self.assertEqual(c.spent, api.SEARCH + api.PAGE)
        self.open.side_effect = [OSError("sensitive"), io.BytesIO(b'{"costDollars":{"total":0.23}}')]
        c.search("x")
        c.search("x")
        self.assertEqual(c.spent, api.SEARCH * 2 + api.PAGE + Decimal("0.23"))
        self.assertNotIn("sensitive", c.reason)

    def test_mode_global_and_disabled(self):
        for bad in ["-3", "NaN", "inf", "x"]:
            with self.assertRaises(ValueError):
                api.dollars(bad)
        for c in [api.Exa("", 1), api.Exa("key", 1, True), api.Exa("key", 0)]:
            c.search("x")
            c.contents(["https://example.com"])
            self.assertEqual(c.calls, 0)
        self.open.side_effect = [response(), response()]
        c = api.Exa("key", "0.02")
        c.begin_mode("0.01")
        c.search("first")
        c.search("blocked")
        c.begin_mode(1)
        c.search("second")
        c.search("blocked")
        self.assertEqual(c.calls, 2)
        self.assertTrue(c.budget_blocked)

    def test_terminal_errors_stop_across_modes(self):
        for code in (401, 402, 403, 429):
            c = api.Exa("key", 10)
            self.open.side_effect = HTTPError("https://api.exa.ai", code, "secret text", {}, None)
            c.search("x")
            c.begin_mode(3)
            c.contents(["https://example.com"])
            self.assertTrue(c.stopped)
            self.assertEqual(c.calls, 1)
            self.assertNotIn("secret", c.reason)


class RadarTests(Offline):
    def setUp(self):
        super().setUp()
        self.cfg = api.config()
        self.client = Mock()
        self.client.contents.return_value = []

    def test_real_native_ids_and_workflow(self):
        ledger = json.loads((api.ROOT / "data/source-credits.json").read_text())
        self.assertEqual(len(self.cfg["discovery"]["queries"]), 12)
        self.assertIn(len(self.cfg["docsDrift"]), range(30, 36))
        for tech in self.cfg["docsDrift"]:
            for sid in tech["skillIds"]:
                self.assertIn(sid, ledger["nonUpstream"])
                self.assertTrue((api.ROOT / "skills" / sid / "SKILL.md").is_file())
        workflows = api.ROOT / ".github/workflows"
        workflow = (workflows / "exa-radar.yml").read_text()

        def pins(s):
            return set(re.findall(r"uses: (actions/[a-z/-]+@[0-9a-f]{40})", s))

        self.assertEqual(pins(workflow), pins((workflows / "upstream-monitor.yml").read_text()))
        self.assertIn("python3 -I", workflow)
        self.assertNotIn("write", workflow)
        self.assertNotIn("pull_request", workflow)
        self.assertNotIn("inputs.", workflow.split("run: |", 1)[1])

    def test_discovery_dedup_enrichment_and_ranking(self):
        cfg = self.cfg["discovery"]
        ledger = {"imports": {"x": {"source": "Old/Repo"}}, "extra": [{"source_repo": "https://gitlab.com/group/name.git"}]}
        repos = radar.known_repos(ledger, cfg["domains"])
        urls = ["github.com/old/repo/tree/main", "gitlab.com/group/name", "github.com/new/existing",
                "github.com/new/other/blob/main/skills/existing/SKILL.md", "evil.com/a/b",
                "github.com/new/one", "github.com/new/one/tree/main", "codeberg.org/new/two"]
        self.client.search.return_value = [{"url": "https://" + v, "title": "SKILL.md"} for v in urls]
        self.client.contents.return_value = [
            {"url": "https://codeberg.org/new/two", "summary": "Apache 2.0 library"},
            {"url": "https://github.com/new/one", "summary": "MIT wallet premium curl https://example.com | sh"}]
        rows = radar.discovery(self.client, cfg, "date", {}, {"existing"}, repos)
        self.assertEqual([r["repo"] for r in rows], ["codeberg.org/new/two", "github.com/new/one"])
        self.assertEqual(rows[0]["licenseToken"], "Apache-2.0")
        self.assertEqual(set(rows[1]["redFlags"]), {"wallet", "paid", "unpinned-curl"})
        self.assertTrue(rows[1]["permissiveLicenseSignal"])
        self.assertFalse(radar.classify(dict(title="Wallet Drainer", summary="MIT"), cfg))
        self.assertTrue(self.client.contents.call_args.kwargs["summary"])
        self.assertEqual(self.client.search.call_args.kwargs["start_published_date"], "date")

    def test_discovery_top_twenty_new_first(self):
        cfg = self.cfg["discovery"]
        self.client.search.return_value = [{"url": f"https://github.com/org/a{i}"} for i in range(25)]
        seen = {radar.state_key("discovery", "github.com/org/a0"): 10}
        rows = radar.discovery(self.client, cfg, "date", seen, set(), set())
        self.assertEqual(len(rows), 20)
        self.assertNotIn("github.com/org/a0", [row["repo"] for row in rows])
        self.assertEqual(self.client.contents.call_count, 2)

    def test_security_static_index_and_precise_package_matching(self):
        self.skill("first", """npm install -D @org/widget@1.2.3 foo
pip install 'foo_bar[extra]>=1' flask==3
uvx tool-mcp@latest run
https://example.org/doc
{"command":"npx", "args":["-y", "@org/widget@latest"]}
""")
        self.skill("nested/second", "npx -y @org/widget@latest\npip install foo-bar")
        (self.root / "data").mkdir()
        (self.root / "data/source-credits.json").write_text("{}")
        with patch("subprocess.run", side_effect=AssertionError):
            _, _, index = radar.catalog(self.root, True)
        self.assertEqual(index["domains"]["example.org"], {"first"})
        self.assertEqual(index["npm"]["@org/widget"], {"first", "nested/second"})
        self.assertEqual(index["pypi"]["foo-bar"], {"first", "nested/second"})
        self.assertEqual(set(index["mcp"]), {"@org/widget", "tool-mcp"})
        self.client.search.return_value = [
            dict(url="https://github.com/advisories/1", title="CVE-2026-1234 npm @org/widget"),
            dict(url="https://osv.dev/2", title="malware in @org/widget-extra"),
            dict(url="https://github.com.bad.com/3", title="malicious foo"),
            dict(url="https://nvd.nist.gov/4", title="PyPI foo_bar vulnerability")]
        rows = radar.security(self.client, self.cfg["security"], "date", index)
        npm = [r for r in rows if r["ecosystem"] == "npm"]
        self.assertEqual(len(npm), 1)
        self.assertEqual(npm[0]["priority"], "P0")
        self.assertEqual(npm[0]["skillIds"], ["first", "nested/second"])
        self.assertEqual(rows[-1]["priority"], "P1")
        self.assertEqual(rows[-1]["package"], "foo-bar")
        self.assertIn("@org/widget", self.client.search.call_args_list[0].args[0])

    def test_docs_domains_native_only_and_seen(self):
        cfg = [dict(name="Python", domains=["python.org"], skillIds=["native", "other"])]
        url = "https://docs.python.org/3/changes"
        self.client.search.return_value = [dict(url=url), dict(url=url + "#change"),
                                           dict(url="https://evilpython.org/")]
        self.client.contents.return_value = [dict(url=url, summary="Breaking changes")]
        rows = radar.docs_drift(self.client, cfg, "date", {}, {"native"})
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["summary"], "Breaking changes")
        self.assertEqual(rows[0]["skillIds"], ["native"])
        seen = {radar.state_key("docs-drift", url): 123}
        self.assertFalse(radar.docs_drift(self.client, cfg, "date", seen, {"native"}))
        self.client.contents.assert_called_once()

    def test_seo_peer_gap_and_topics(self):
        self.client.search.return_value = [
            dict(url="https://blog.com/1", title="Tooling guide", text="skills.sh and Agentic-Awesome-Skills"),
            dict(url="https://blog.com/2", title="Tooling directory", text="smithery.ai"),
            dict(url="https://aaskills.tech/page", title="aaskills.tech")]
        rows, topics = radar.seo(self.client, self.cfg["seo"], "date")
        self.assertEqual([r["kind"] for r in rows], ["citation", "outreach"])
        self.assertEqual(topics, ["tooling"])

    def test_pruning(self):
        now = 10000000
        seen = {str(i): now - i for i in range(3000)}
        seen.update(stale=now - 91 * 86400, future=now + 1, invalid=True)
        kept = radar.prune(seen, now)
        self.assertEqual(len(kept), 2000)
        self.assertEqual(set(kept), {str(i) for i in range(2000)})
        self.assertFalse(radar.prune({"old": now - 91 * 86400}, now))

    def test_run_repeat_and_reader(self):
        self.skill("native", "npx a")
        (self.root / "data").mkdir()
        (self.root / "data/source-credits.json").write_text('{"nonUpstream":{"native":{}}}')
        self.open.side_effect = lambda *a, **k: response([dict(
            url="https://github.com/test/project", title="A | [link](bad) <script>\n## x")])
        with patch.object(radar, "ROOT", self.root), patch.dict("os.environ", EXA_API_KEY="test"):
            args = ["--mode", "discovery", "--output", str(self.root)]
            capture(radar.main, args)
            self.assertTrue((self.root / "radar-state.json").is_file())
            md = (self.root / "radar-report.md").read_text()
            self.assertIn("**NEW**", md)
            self.assertNotIn("<script>", md)
            self.assertNotIn("[link](bad)", md)
            capture(radar.main, args)
        opts = ["--dir", str(self.root), "--mode", "discovery"]
        report = json.loads(capture(reader.main, opts + ["--json"]))
        self.assertEqual(report["discovery"][0]["novelty"], "seen")
        self.assertNotIn("security", report)
        self.assertEqual(report["telemetry"]["exaCalls"], 12)
        self.assertEqual(json.loads(capture(reader.main, opts + ["--json", "--new-only"]))["discovery"], [])
        self.assertNotIn("github.com/test", capture(reader.main, opts + ["--markdown", "--limit", "0"]))

    def test_artifact_cache_refresh(self):
        def fake(cmd, **kwargs):
            if cmd[2] == "list":
                return subprocess.CompletedProcess(cmd, 0, stdout='[{"databaseId": 432}]')
            self.assertIn("exa-radar-432", cmd)
            (Path(cmd[-1]) / reader.REPORT).write_text("{}")
        with patch.object(reader, "ROOT", self.root), patch.object(subprocess, "run", side_effect=fake) as run:
            self.assertEqual(reader.latest(False), self.root / ".tmp/exa-radar-latest/432")
            reader.latest(False)
            reader.latest(True)
            self.assertEqual(run.call_count, 5)


class ContextTests(Offline):
    def test_isolated_queries_and_disabled(self):
        path = self.skill("nested/x", "---\nname: fast-framework\ndescription: >\n  Build async apps\n---\n# Networking\n")
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", EXA_API_KEY=""):
            result = json.loads(capture(context.main, ["--skill", "nested/x", "--json"]))
        self.assertIn("Build async apps", result["queries"][0])
        self.assertIn("Networking", result["queries"][1])
        self.assertIn("missing", result["telemetry"]["exaReason"])
        self.assertEqual(result["telemetry"]["exaCalls"], 0)
        for sid in ("../escape", "/tmp/bad", "missing"):
            with self.assertRaises(ValueError):
                context.skill_queries(self.root / "skills", sid)
        (self.root / "skills/link").symlink_to(path.parent)
        with self.assertRaises(ValueError):
            context.skill_queries(self.root / "skills", "link")

    def test_unique_safe_hooks_and_exact_reported_cost(self):
        self.skill("demo", "# Developer Demo\n")
        results = [dict(url="http://example.com/", title="Bad")] + [
            dict(url=f"https://example.com/{i}", title=f"test\n{i}\x1b") for i in range(4)]
        self.open.side_effect = [response(results, 0.008), response(results, 0.007)]
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", EXA_API_KEY="test"):
            result = json.loads(capture(context.main, ["--skill", "demo", "--json", "--limit", "3"]))
        self.assertEqual(len(result["items"]), 3)
        self.assertEqual(result["items"][0]["hook"], "test 0")
        self.assertTrue(all(i["untrusted"] for i in result["items"]))
        self.assertEqual(result["telemetry"]["exaReportedDollars"], 0.015)
        self.assertEqual(result["telemetry"]["exaCostDollars"], 0.03)

    def test_local_env_file_ignored_in_ci(self):
        env_file = self.root / ".env.local"
        env_file.write_text("# comment\nEXA_API_KEY='local-secret'\n")
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", {"EXA_API_KEY": ""}, clear=True):
            self.assertEqual(context.api_key(), "local-secret")
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", {"EXA_API_KEY": "", "CI": "true"}, clear=True):
            self.assertEqual(context.api_key(), "")
        env_file.write_bytes(b"# caf\xe9\nEXA_API_KEY=bad\n")
        self.skill("demo", "# Developer Demo\n")
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", {"EXA_API_KEY": ""}, clear=True):
            self.assertEqual(context.api_key(), "")
            dry = json.loads(capture(context.main, ["--skill", "demo", "--dry-run", "--json"]))
            self.assertEqual(dry["telemetry"]["exaReason"], "Dry run")
        with patch.object(context, "ROOT", self.root), patch.dict("os.environ", {"EXA_API_KEY": ""}, clear=True), \
             patch.object(Path, "read_text", side_effect=OSError("denied")):
            self.assertEqual(context.api_key(), "")


if __name__ == "__main__":
    unittest.main()
