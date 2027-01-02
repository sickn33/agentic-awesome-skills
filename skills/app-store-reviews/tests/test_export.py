"""Runs the download script against a small stand-in for Apple's API on this computer, which checks tokens, paging and
filters. No network, no key from Apple and nothing to install: openssl makes a throwaway key and checks the signatures.
"""
import base64
import contextlib
import csv
import functools
import http.server
import io
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import unittest.mock
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = next(p for p in (os.path.join(ROOT, "skills", "app-store-reviews"), ROOT) if os.path.isdir(os.path.join(p, "scripts")))
sys.path.insert(0, os.path.join(SKILL, "scripts"))
import export_reviews  # noqa: E402


def openssl(*args, data=None):
    return subprocess.run(["openssl", *args], input=data, capture_output=True, check=True).stdout


ISSUER, TEAM, OWN = "57246542-96fe-1a63-e053-0824d011072a", "2X9R4HXF34", "N7W3K5Q2PD"
PEM = openssl("pkcs8", "-topk8", "-nocrypt", data=openssl("ecparam", "-name", "prime256v1", "-genkey", "-noout"))
PUBLIC = openssl("ec", "-pubout", data=PEM)
TEXTS = ["Crashes since 4.2", '=HYPERLINK("http://x")', "Schön, aber zu teuer 😀", 'Says "hi", twice\nand on two lines']


def review(i):
    r = {"type": "customerReviews", "id": f"r{i}", "attributes": {"rating": i % 5 + 1, "title": f"Title {i}", "body": TEXTS[i % 4],
         "reviewerNickname": f"Person {i}", "createdDate": f"20{26 - i // 200:02}-{12 - i // 25 % 12:02}-{28 - i % 25:02}T08:10:34-08:00", "territory": "USA" if i % 2 else "DEU"}}
    if i % 10 == 0:
        r["relationships"] = {"response": {"data": {"type": "customerReviewResponses", "id": f"a{i}"}}}
    return r


REVIEWS = [review(i) for i in range(450)]


def signed(data, signature):
    """Does openssl accept it? A token has r and s as 32 bytes each, openssl wants them as ASN.1."""
    def number(b):
        b = b.lstrip(b"\0")
        b = b"\0" + b if not b or b[0] > 127 else b
        return bytes([2, len(b)]) + b
    both = number(signature[:32]) + number(signature[32:])
    with tempfile.TemporaryDirectory() as d:
        files = os.path.join(d, "public.pem"), os.path.join(d, "signature")
        for name, content in zip(files, (PUBLIC, bytes([0x30, len(both)]) + both)):
            with open(name, "wb") as f: f.write(content)
        return subprocess.run(["openssl", "dgst", "-sha256", "-verify", files[0], "-signature", files[1]], input=data, capture_output=True).returncode == 0


@functools.lru_cache(maxsize=None)
def valid(token):
    """What Apple's documentation asks of a token, for a team key and for an individual one."""
    parts = [base64.urlsafe_b64decode(x + "=" * (-len(x) % 4)) for x in token.split(".")]
    head, claims, now = json.loads(parts[0]), json.loads(parts[1]), time.time()
    who = {TEAM: {"iss": ISSUER}, OWN: {"sub": "user"}}[head["kid"]]
    return (head["alg"] == "ES256" and head["typ"] == "JWT" and claims["aud"] == "appstoreconnect-v1" and {k: claims[k] for k in ("iss", "sub") if k in claims} == who
            and claims["iat"] <= now < claims["exp"] <= claims["iat"] + 1200 and len(parts[2]) == 64 and signed(token.rsplit(".", 1)[0].encode(), parts[2]))


class Apple(http.server.BaseHTTPRequestHandler):
    fail, seen, hidden = [], [], False

    def log_message(self, *a): pass

    def reply(self, code, body):
        b = json.dumps(body).encode()
        self.send_response(code); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)

    def do_GET(self):
        kind, token = self.headers["Authorization"].split()
        if kind != "Bearer" or not valid(token):
            return self.reply(401, {})
        if Apple.fail:
            return self.reply(Apple.fail.pop(0), {})
        u = urllib.parse.urlsplit(self.path); q = dict(urllib.parse.parse_qsl(u.query)); Apple.seen.append(u.path + "?" + urllib.parse.unquote(u.query))
        if Apple.hidden and "ersions" in u.path:
            return self.reply(403, {})
        if u.path == "/v1/apps/1000000001/appStoreVersions":
            return self.reply(200, {"data": [{"id": "v1", "type": "appStoreVersions", "attributes": {"versionString": "4.2"}}, {"id": "v2", "type": "appStoreVersions", "attributes": {"versionString": "4.1"}}], "links": {}})
        if u.path == "/v1/apps":
            apps = [("2000000000", "com.example.app.beta"), ("1000000001", "com.Example.app"), ("1000000002", "io.id1.other")]
            return self.reply(200, {"data": [{"id": i, "type": "apps", "attributes": {"bundleId": b}} for i, b in apps if b.lower().startswith(q["filter[bundleId]"].lower())], "links": {}})
        if u.path == "/v1/apps/1000000002/customerReviews":
            return self.reply(403, {})
        rows = {"/v1/apps/1000000001/customerReviews": REVIEWS, "/v1/appStoreVersions/v1/customerReviews": REVIEWS[:5], "/v1/appStoreVersions/v2/customerReviews": REVIEWS[5:440]}.get(u.path)
        if rows is None:
            return self.reply(404, {})
        if "filter[rating]" in q: rows = [r for r in rows if str(r["attributes"]["rating"]) in q["filter[rating]"].split(",")]
        if "filter[territory]" in q: rows = [r for r in rows if r["attributes"]["territory"] in q["filter[territory]"].split(",")]
        if q.get("exists[publishedResponse]") == "false": rows = [r for r in rows if "relationships" not in r]
        n, at = int(q["limit"]), int(q.get("cursor", 0)); part = rows[at:at + n]; links = {}
        if at + n < len(rows): links["next"] = f"http://{self.headers['Host']}{u.path}?" + urllib.parse.urlencode({**q, "cursor": at + n})
        included = [{"type": "customerReviewResponses", "id": "a" + r["id"][1:], "attributes": {"responseBody": "Thank you!", "lastModifiedDate": "2026-12-30T10:00:00Z", "state": "PUBLISHED"}} for r in part if "relationships" in r and q.get("include") == "response"]
        self.reply(200, {"data": part, "included": included, "links": links})


class Export(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Apple)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        export_reviews.API = f"http://127.0.0.1:{cls.server.server_port}"
        cls.dir = tempfile.TemporaryDirectory()
        cls.team, cls.own = (os.path.join(cls.dir.name, n) for n in (f"AuthKey_{TEAM}.p8", f"ApiKey_{OWN}.p8"))
        for f in (cls.team, cls.own):
            with open(f, "wb") as h: h.write(PEM)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown(); cls.server.server_close(); cls.dir.cleanup()

    def setUp(self):
        Apple.fail, Apple.seen, Apple.hidden = [], [], False

    def run_it(self, *args, app="1000000001", key=None, issuer=ISSUER, out="r.csv", err=None):
        file, text = os.path.join(self.dir.name, out), io.StringIO()
        argv = ["--app", app, "--key", key or self.team, "--out", file, *(["--issuer", issuer] if issuer else []), *args]
        with contextlib.redirect_stdout(text), contextlib.redirect_stderr(err or io.StringIO()):
            export_reviews.main(argv, wait=lambda s: None)
        if out.endswith(".json"):
            with open(file, encoding="utf-8") as f: return json.load(f), text.getvalue()
        with open(file, encoding="utf-8-sig", newline="") as f: return list(csv.DictReader(f)), text.getvalue()

    def test_all_pages_and_text(self):
        rows, said = self.run_it()
        self.assertEqual([r["id"] for r in rows], [f"r{i}" for i in range(450)])
        self.assertEqual(len(Apple.seen), 3); self.assertIn("450 reviews", said)
        self.assertEqual(rows[1]["review"], "'" + TEXTS[1]); self.assertEqual(rows[2]["review"], TEXTS[2]); self.assertEqual(rows[3]["review"], TEXTS[3])
        self.assertEqual([rows[0]["date"], rows[0]["response_date"], rows[1]["response_date"]], ["2026-12-28 16:10:34", "2026-12-30 10:00:00", ""])
        self.assertEqual(rows[0]["response"], "Thank you!"); self.assertEqual(rows[1]["response"], ""); self.assertNotIn("nickname", rows[0])

    def test_individual_key_and_link(self):
        rows, _ = self.run_it(app="https://apps.apple.com/us/app/some-idea/id1000000001?mt=8", key=self.own, issuer=None, out="new folder/r.json")
        self.assertEqual(len(rows), 450); self.assertEqual(rows[1]["review"], TEXTS[1]); self.assertEqual(rows[0]["date"], "2026-12-28T08:10:34-08:00")

    def test_bundle_id(self):
        rows, _ = self.run_it(app="com.example.app")
        self.assertEqual(len(rows), 450); self.assertTrue(Apple.seen[0].startswith("/v1/apps?"))
        for app, word in (("com.example", "no app with the bundle ID com.example"), ("io.id1.other", "role must be")):
            with self.assertRaises(SystemExit) as e: self.run_it(app=app)
            self.assertIn(word, str(e.exception))
        Apple.fail = [403]
        with self.assertRaises(SystemExit) as e: self.run_it(app="com.example.app")
        self.assertIn("may not look up bundle IDs", str(e.exception))

    def test_key_from_the_environment(self):
        out = os.path.join(self.dir.name, "env.csv")
        plain = os.path.join(self.dir.name, "key.p8")
        with open(plain, "wb") as f: f.write(PEM)
        with unittest.mock.patch.dict(os.environ, {"ASC_PRIVATE_KEY_PATH": plain, "ASC_KEY_ID": TEAM, "ASC_ISSUER_ID": ISSUER}), contextlib.redirect_stdout(io.StringIO()):
            export_reviews.main(["--app", "1000000001", "--out", out])
            export_reviews.main(["--app", "1000000001", "--out", out, "--key", self.own])  # an individual key: no issuer ID from there
        with contextlib.redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as e:
            export_reviews.main(["--app", "1000000001", "--out", out])
        self.assertIn("--key", str(e.exception))

    def test_filters(self):
        rows, _ = self.run_it("--stars", "1,2", "--countries", "usa", "--unanswered", "--nicknames")
        self.assertTrue(rows); self.assertEqual({r["stars"] for r in rows}, {"1", "2"}); self.assertEqual({r["country"] for r in rows}, {"USA"}); self.assertTrue(rows[0]["nickname"])

    def test_since_stops_early(self):
        rows, _ = self.run_it("--since", "2026-12-20")
        self.assertEqual(len(rows), 9); self.assertEqual(len(Apple.seen), 1)

    def test_versions(self):
        rows, _ = self.run_it("--versions")
        self.assertEqual([rows[0]["version"], rows[5]["version"], rows[445]["version"]], ["4.2", "4.1", ""])

    def test_versions_the_key_may_not_list(self):
        Apple.hidden = True; err = io.StringIO()
        rows, said = self.run_it("--versions", err=err)
        self.assertEqual(len(rows), 450); self.assertEqual({r["version"] for r in rows}, {""}); self.assertIn("450 reviews", said)
        self.assertIn("may not list the app's versions", err.getvalue())

    def test_waits_and_retries(self):
        Apple.fail = [429, 503]
        rows, said = self.run_it()
        self.assertEqual(len(rows), 450); self.assertIn("5 requests", said)

    def test_signature_is_always_64_bytes(self):
        for i in range(60):  # r or s starts with zeros once in a while
            self.assertEqual(len(export_reviews.sign(self.team, b"%d" % i)), 64)

    def test_the_stand_in_notices_a_wrong_signature(self):
        s = export_reviews.sign(self.team, b"text")
        self.assertEqual([signed(b"text", s), signed(b"other", s), signed(b"text", s[32:] + s[:32])], [True, False, False])

    def test_wrong_key_file(self):
        bad = os.path.join(self.dir.name, "AuthKey_BADBADBAD1.p8")
        with open(bad, "w") as f: f.write("not a key")
        for key, word in ((bad, "isn't an App Store Connect private key"), (bad + "x", "--key-id"), (os.path.join(self.dir.name, "AuthKey_MISSING123.p8"), "no key file")):
            with self.assertRaises(SystemExit) as e: self.run_it(key=key)
            self.assertIn(word, str(e.exception))

    def test_clear_errors(self):
        for kw, word in (({"issuer": None}, "--issuer"), ({"app": "1000000002"}, "role must be"), ({"app": "1000000003"}, "404"), ({"app": "abc"}, "must be a number"), ({"app": "https://apps.apple.com/us/app/x"}, "must be a number")):
            with self.assertRaises(SystemExit) as e: self.run_it(**kw)
            self.assertIn(word, str(e.exception))


if __name__ == "__main__":
    unittest.main()
