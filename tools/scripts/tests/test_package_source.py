"""Registry fixtures are inert. No external service is contacted by this suite."""
import base64
import hashlib
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check_package_source as verifier


class PackageSourceTests(unittest.TestCase):
    def setUp(self):
        self.upstream = "https://github.com/example/project"
        self.integrity = "sha512-" + base64.b64encode(hashlib.sha512(b"demo").digest()).decode()
        self.digest = hashlib.sha256(b"demo").hexdigest()
        self.npm = {
            "name": "@example/demo", "version": "1.2.3",
            "repository": {"url": "git+" + self.upstream + ".git"},
            "dist": {"tarball": "https://registry.npmjs.org/@example/demo/-/demo-1.2.3.tgz",
                     "integrity": self.integrity},
        }
        artifact = {"filename": "my_demo-1.0.tar.gz", "url": "https://files.pythonhosted.org/packages/my_demo-1.0.tar.gz"}
        self.index = {"name": "my-demo", "project-status": {"status": "active"},
                      "files": [{**artifact, "hashes": {"sha256": self.digest}, "yanked": False}]}
        self.pypi = {"info": {"name": "My_Demo", "version": "1.0", "project_urls": {"Source": self.upstream}},
                     "urls": [{**artifact, "digests": {"sha256": self.digest}, "yanked": False}]}
        self.records = {
            ("registry.npmjs.org", "/@example%2Fdemo/1.2.3"): self.npm,
            ("pypi.org", "/simple/my-demo/"): self.index,
            ("pypi.org", "/pypi/my-demo/1.0/json"): self.pypi,
        }
        self.calls = []

    def fixture(self, host, path):
        self.calls.append((host, path))
        return self.records[(host, path)]

    def check(self, registry, **override):
        values = (dict(name="@example/demo", version="1.2.3", digest=self.integrity) if registry == "npm"
                  else dict(name="my.demo", version="1.0", digest=self.digest))
        params = dict(values, source=self.upstream, read=self.fixture)
        params.update(override)
        return verifier.check_package(registry, **params)["status"]

    def test_only_fixed_registry_metadata_is_read(self):
        self.assertEqual(self.check("npm"), "matched")
        self.assertEqual(self.check("pypi"), "matched")
        self.assertEqual(self.calls, list(self.records))

    def test_private_locations_and_loose_versions_never_reach_network(self):
        for registry in ("npm", "pypi"):
            for arg in ({"version": "latest"}, {"version": ">=1.0"}, {"name": "https://elsewhere.invalid"},
                        {"name": "../file"}, {"source": "https://user@example.com/secret"}, {"digest": ""}):
                self.assertEqual(self.check(registry, **arg), "unverified")
        self.assertFalse(self.calls)

    def test_wrong_owner_version_or_artifact_is_unverified(self):
        for registry in ("npm", "pypi"):
            self.assertEqual(self.check(registry, source=self.upstream + "-impostor"), "unverified")
        self.npm["dist"]["tarball"] = "https://example.invalid/demo.tgz"
        self.assertEqual(self.check("npm"), "unverified")
        self.pypi["urls"][0]["digests"]["sha256"] = "0" * 64
        self.assertEqual(self.check("pypi"), "unverified")
        self.assertTrue(all(call in self.records for call in self.calls))

    def test_yanked_deprecated_quarantined_or_empty_are_not_recommended(self):
        self.npm["deprecated"] = "removed"
        self.assertEqual(self.check("npm"), "unverified")
        self.pypi["urls"][0]["yanked"] = True
        self.assertEqual(self.check("pypi"), "unverified")
        self.index["project-status"]["status"] = "quarantined"
        self.pypi["urls"][0]["yanked"] = False
        self.assertEqual(self.check("pypi"), "unverified")
        self.index["project-status"]["status"] = "active"
        self.index["files"] = []
        self.assertEqual(self.check("pypi"), "unverified")

    def test_network_failure_is_distinct_from_absent_project(self):
        def fail(error):
            def read(*args):
                raise error
            return read
        for registry in ("npm", "pypi"):
            self.assertEqual(self.check(registry, read=fail(FileNotFoundError())), "unverified")
            self.assertEqual(self.check(registry, read=fail(TimeoutError())), "incomplete")
            self.assertEqual(self.check(registry, read=fail(ValueError())), "incomplete")

    @patch.object(verifier.http.client, "HTTPSConnection")
    def test_redirect_is_never_followed(self, connection):
        connection.return_value.getresponse.return_value.status = 302
        self.assertEqual(self.check("pypi", read=verifier._read), "incomplete")
        connection.assert_called_once_with("pypi.org", timeout=12)
        connection.return_value.request.assert_called_once()
        connection.return_value.close.assert_called_once()


if __name__ == "__main__":
    unittest.main()
