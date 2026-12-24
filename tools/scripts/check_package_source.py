#!/usr/bin/env python3
"""Compare a maintainer-supplied public package pin with registry metadata.

This opt-in check contacts only npm or PyPI. It never follows a link from an
artifact, downloads a distribution, executes a package or reads user credentials.
A match does not establish publisher identity or authorize installation.
"""
from __future__ import annotations

import argparse
import http.client
import json
import re
from urllib.parse import quote, urlsplit

MAX_RECORD_BYTES = 8 * 1024 * 1024


def _read(host: str, path: str) -> dict:
    connection = http.client.HTTPSConnection(host, timeout=12)
    accept = "application/vnd.pypi.simple.v1+json" if path.startswith("/simple/") else "application/json"
    try:
        connection.request("GET", path, headers={"Accept": accept, "User-Agent": "AAS-package-review/1"})
        response = connection.getresponse()
        if response.status == 404:
            raise FileNotFoundError
        if response.status != 200:
            raise OSError("Registry did not return a record")
        raw = response.read(MAX_RECORD_BYTES + 1)
        if len(raw) > MAX_RECORD_BYTES:
            raise ValueError("Oversized registry response")
        record = json.loads(raw)
        if not isinstance(record, dict):
            raise ValueError("Invalid registry response")
        return record
    finally:
        connection.close()


def _source(url: object) -> tuple[str, str] | None:
    if not isinstance(url, str) or not url or re.search(r"[\s\\]", url):
        return None
    parts = urlsplit(url.removeprefix("git+"))
    if (parts.scheme != "https" or not parts.hostname or parts.netloc.lower() != parts.hostname
            or parts.query or parts.fragment):
        return None
    path = parts.path.rstrip("/").removesuffix(".git")
    if not path or any(piece in {"", ".", ".."} for piece in path.split("/")[1:]):
        return None
    return parts.hostname, path.casefold() if parts.hostname == "github.com" else path


def _pypi_name(name: str) -> str:
    return re.sub("[-_.]+", "-", name).lower()


def check_package(registry: str, name: str, version: str, source: str, digest: str, *, read=_read) -> dict:
    def result(status, reason):
        return {"status": status, "reason": reason}

    bad = result("unverified", "Require an exact public name, version, HTTPS source and artifact digest.")
    try:
        upstream = _source(source)
    except ValueError:
        return bad
    if not upstream or not re.fullmatch(r"[0-9][a-zA-Z0-9.+!-]{0,95}", version):
        return bad
    mismatch = result("unverified", "Release identity, source or artifact digest differs, or release unavailable.")
    try:
        if registry == "npm":
            if (not re.fullmatch(r"(?:@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*", name)
                    or len(name) > 214 or not re.fullmatch(r"sha512-[A-Za-z0-9+/]{86}==", digest)):
                return bad
            data = read("registry.npmjs.org", f"/{quote(name, safe='@')}/{quote(version, safe='')}")
            repo = data.get("repository")
            src = repo.get("url") if isinstance(repo, dict) else repo
            dist = data.get("dist", {})
            tarball = f"https://registry.npmjs.org/{name}/-/{name.split('/')[-1]}-{version}.tgz"
            if (data.get("name") != name or data.get("version") != version or data.get("deprecated")
                    or _source(src) != upstream or dist.get("integrity") != digest
                    or dist.get("tarball") != tarball):
                return mismatch
        elif registry == "pypi":
            if (not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,198}[A-Za-z0-9])?", name)
                    or not re.fullmatch(r"[a-f0-9]{64}", digest)):
                return bad
            slug = _pypi_name(name)
            index = read("pypi.org", f"/simple/{slug}/")
            if _pypi_name(index["name"]) != slug or index["project-status"]["status"] != "active":
                return result("unverified", "Project is unavailable or not active.")
            files = [item for item in index["files"] if item.get("hashes", {}).get("sha256") == digest
                     and item.get("yanked", False) is False]
            if not files:
                return mismatch
            data = read("pypi.org", f"/pypi/{slug}/{quote(version, safe='')}/json")
            info = data["info"]
            if (_pypi_name(info["name"]) != slug or info["version"] != version or info.get("yanked")
                    or not any(_source(link) == upstream for key, link in (info.get("project_urls") or {}).items()
                               if key.casefold() in {"source", "source code", "code", "repository", "github", "source repository"})):
                return mismatch
            for item in data["urls"]:
                url = _source(item.get("url"))
                if (url and url[0] == "files.pythonhosted.org" and not item.get("yanked")
                        and item["digests"]["sha256"] == digest
                        and any(f["filename"] == item["filename"] and f["url"] == item["url"] for f in files)):
                    break
            else:
                return mismatch
        else:
            return bad
    except FileNotFoundError:
        return result("unverified", "No public record for that package or version.")
    except (OSError, http.client.HTTPException, ValueError, TypeError, KeyError, AttributeError, RecursionError):
        return result("incomplete", "Registry unavailable or metadata incomplete. Withhold installation guidance.")
    return result("matched", "Registry metadata matches the supplied pin. Verify upstream ownership separately.")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("registry", choices=["pypi", "npm"])
    parser.add_argument("name")
    parser.add_argument("version")
    parser.add_argument("--source", required=True, help="Independently reviewed HTTPS repository URL")
    parser.add_argument("--digest", required=True, help="PyPI file SHA-256 (hex) or npm sha512-... integrity value")
    result = check_package(**vars(parser.parse_args(argv)))
    print(json.dumps(result))
    return {"matched": 0, "unverified": 1, "incomplete": 2}[result["status"]]


if __name__ == "__main__":
    raise SystemExit(main())
