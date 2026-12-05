# Local HTTP Byte-Range Loopback Harness

This self-contained Python `pytest` module starts an ephemeral loopback HTTP/1.1 server (`127.0.0.1:0`) and verifies RFC 9110 byte-range, `Content-Range`, `416`, `If-Range`, fallback, `Content-Length`, and `multipart/byteranges` behavior alongside non-vacuous broken-server mutations.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `pytest==9.1.1` (uses Python stdlib `http.server` and `http.client`):

```bash
pip install pytest==9.1.1
pytest -W error -v test_http_range.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/http-range-response-testing/references/http-range-loopback-harness.md"
git show "${COMMIT_SHA}:${PATH_IN_REPO}" > reference.md
```

```bash
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8-sig")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_http_range.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from contextlib import contextmanager
from dataclasses import dataclass
from email.parser import BytesParser
from email.policy import default as email_default
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import re
import threading
from typing import Iterator

import pytest


PAYLOAD = b"0123456789ABCDEFGHIJKLMNOPQRSTUV"  # 32 ASCII bytes
STRONG_ETAG = '"artifact-v1-32b"'


def _parse_range_header(header: str, total_len: int) -> tuple[str, list[tuple[int, int]]]:
    """Limited synthetic loopback fixture parser (not a production RFC 9110 parser).

    Return ('ok', [(start, end), ...]) | ('unsatisfiable', []) | ('invalid', []).
    """
    if not header.startswith("bytes="):
        return ("invalid", [])
    spec = header[len("bytes=") :].strip()
    if not spec:
        return ("invalid", [])

    ranges: list[tuple[int, int]] = []
    unsatisfiable = False
    for part in spec.split(","):
        item = part.strip()
        m = re.fullmatch(r"(\d*)-(\d*)", item)
        if not m:
            return ("invalid", [])
        start_s, end_s = m.groups()
        if not start_s and not end_s:
            return ("invalid", [])
        if total_len == 0:
            unsatisfiable = True
            continue
        if not start_s:
            suffix = int(end_s)
            if suffix == 0:
                unsatisfiable = True
                continue
            start = max(0, total_len - suffix)
            end = total_len - 1
            ranges.append((start, end))
        elif not end_s:
            start = int(start_s)
            if start >= total_len:
                unsatisfiable = True
                continue
            ranges.append((start, total_len - 1))
        else:
            start, end = int(start_s), int(end_s)
            if start > end:
                return ("invalid", [])
            if start >= total_len:
                unsatisfiable = True
                continue
            ranges.append((start, min(end, total_len - 1)))

    if not ranges and unsatisfiable:
        return ("unsatisfiable", [])
    if not ranges:
        return ("invalid", [])
    return ("ok", ranges)


@dataclass
class ServerConfig:
    payload: bytes = PAYLOAD
    etag: str = STRONG_ETAG
    support_ranges: bool = True
    support_multipart: bool = True
    bug_mode: str | None = None
    # bug_mode options:
    # - "off_by_one": strips last inclusive byte
    # - "missing_content_range": omits Content-Range on 206
    # - "wrong_416": sends 200 instead of 416 or omits bytes */N
    # - "stale_if_range_206": ignores stale If-Range and sends 206 anyway
    # - "bad_content_length": declares Content-Length = len(body) + 2


@contextmanager
def run_loopback_server(cfg: ServerConfig) -> Iterator[int]:
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args: object) -> None:  # noqa: A003
            return

        def do_GET(self) -> None:  # noqa: N802
            total = len(cfg.payload)
            if self.path == "/ignore-range" or not cfg.support_ranges:
                body = cfg.payload
                self.send_response(200)
                self.send_header("Accept-Ranges", "none")
                self.send_header("ETag", cfg.etag)
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            range_hdr = self.headers.get("Range")
            if_range_hdr = self.headers.get("If-Range")

            if range_hdr and if_range_hdr is not None and cfg.bug_mode != "stale_if_range_206":
                if if_range_hdr.strip() != cfg.etag:
                    body = cfg.payload
                    self.send_response(200)
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("ETag", cfg.etag)
                    self.send_header("Content-Type", "application/octet-stream")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return

            if not range_hdr:
                body = cfg.payload
                self.send_response(200)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("ETag", cfg.etag)
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            kind, ranges = _parse_range_header(range_hdr, total)
            if kind == "invalid":
                body = cfg.payload
                self.send_response(200)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("ETag", cfg.etag)
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if kind == "unsatisfiable":
                if cfg.bug_mode == "wrong_416":
                    self.send_response(416)
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                self.send_response(416)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes */{total}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            if len(ranges) > 1 and not cfg.support_multipart:
                body = cfg.payload
                self.send_response(200)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("ETag", cfg.etag)
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if len(ranges) == 1:
                start, end = ranges[0]
                slice_bytes = cfg.payload[start:end] if cfg.bug_mode == "off_by_one" else cfg.payload[start : end + 1]
                declared_len = len(slice_bytes) + 2 if cfg.bug_mode == "bad_content_length" else len(slice_bytes)
                self.send_response(206)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("ETag", cfg.etag)
                self.send_header("Content-Type", "application/octet-stream")
                if cfg.bug_mode != "missing_content_range":
                    self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
                self.send_header("Content-Length", str(declared_len))
                self.end_headers()
                self.wfile.write(slice_bytes)
                return

            boundary = "RANGEBOUNDARY9110"
            chunks: list[bytes] = []
            for start, end in ranges:
                part_body = cfg.payload[start : end + 1]
                chunks.append(
                    (
                        f"--{boundary}\r\n"
                        f"Content-Type: application/octet-stream\r\n"
                        f"Content-Range: bytes {start}-{end}/{total}\r\n\r\n"
                    ).encode("ascii")
                    + part_body
                    + b"\r\n"
                )
            chunks.append(f"--{boundary}--\r\n".encode("ascii"))
            body = b"".join(chunks)
            self.send_response(206)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("ETag", cfg.etag)
            self.send_header("Content-Type", f"multipart/byteranges; boundary={boundary}")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield port
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2.0)


def _request(port: int, path: str = "/artifact.bin", headers: dict[str, str] | None = None) -> tuple[int, dict[str, str], bytes]:
    conn = HTTPConnection("127.0.0.1", port, timeout=2.0)
    try:
        conn.request("GET", path, headers=headers or {"Connection": "close"})
        resp = conn.getresponse()
        body = resp.read()
        hdrs = {k.lower(): v for k, v in resp.getheaders()}
        return resp.status, hdrs, body
    finally:
        conn.close()


def audit_single_range_response(
    port: int,
    *,
    range_header: str,
    expected_start: int,
    expected_end: int,
    expected_payload: bytes = PAYLOAD,
    if_range: str | None = None,
) -> None:
    hdrs_in = {"Range": range_header, "Connection": "close"}
    if if_range is not None:
        hdrs_in["If-Range"] = if_range
    status, hdrs, body = _request(port, "/artifact.bin", hdrs_in)
    assert status == 206, f"Expected 206 Partial Content for {range_header}, got {status}"
    expected_slice = expected_payload[expected_start : expected_end + 1]
    assert hdrs.get("content-range") == f"bytes {expected_start}-{expected_end}/{len(expected_payload)}"
    assert int(hdrs["content-length"]) == len(body) == len(expected_slice)
    assert body == expected_slice


def test_single_open_ended_and_suffix_ranges() -> None:
    with run_loopback_server(ServerConfig()) as port:
        audit_single_range_response(port, range_header="bytes=0-4", expected_start=0, expected_end=4)
        audit_single_range_response(port, range_header="bytes=7-7", expected_start=7, expected_end=7)
        audit_single_range_response(port, range_header="bytes=20-", expected_start=20, expected_end=31)
        audit_single_range_response(port, range_header="bytes=-6", expected_start=26, expected_end=31)
        audit_single_range_response(port, range_header="bytes=-999", expected_start=0, expected_end=31)


def audit_unsatisfiable_416(port: int, *, range_header: str = "bytes=99-120", total_len: int = len(PAYLOAD)) -> None:
    """Assert 416 status and explicit application-contract Content-Range (RFC 9110 SHOULD, not MUST)."""
    status, hdrs, body = _request(port, "/artifact.bin", {"Range": range_header, "Connection": "close"})
    assert status == 416, f"Expected 416 Range Not Satisfiable, got {status}"
    assert hdrs.get("content-range") == f"bytes */{total_len}"
    assert hdrs.get("content-length") == "0"
    assert body == b""


def audit_stale_if_range_fallback(port: int, *, expected_payload: bytes = PAYLOAD) -> None:
    status, hdrs, body = _request(
        port, "/artifact.bin", {"Range": "bytes=4-9", "If-Range": '"stale-etag"', "Connection": "close"}
    )
    assert status == 200, f"Expected 200 OK fallback on stale If-Range, got {status}"
    assert "content-range" not in hdrs
    assert int(hdrs["content-length"]) == len(expected_payload)
    assert body == expected_payload


def test_unsatisfiable_416_and_malformed_range_handling() -> None:
    with run_loopback_server(ServerConfig()) as port:
        audit_unsatisfiable_416(port)

        status_bad, hdrs_bad, body_bad = _request(port, "/artifact.bin", {"Range": "bytes=12-4", "Connection": "close"})
        assert status_bad == 200
        assert "content-range" not in hdrs_bad
        assert body_bad == PAYLOAD


def test_if_range_matching_vs_stale_and_weak_validator() -> None:
    with run_loopback_server(ServerConfig()) as port:
        audit_single_range_response(
            port, range_header="bytes=4-9", expected_start=4, expected_end=9, if_range=STRONG_ETAG
        )
        audit_stale_if_range_fallback(port)
        # RFC 9110 s13.1.5 requires strong comparison: weak validator W/"..." must fall back to 200 OK
        status_w, hdrs_w, body_w = _request(
            port, "/artifact.bin", {"Range": "bytes=4-9", "If-Range": f"W/{STRONG_ETAG}", "Connection": "close"}
        )
        assert status_w == 200 and "content-range" not in hdrs_w and body_w == PAYLOAD


def test_rfc_permitted_full_response_fallback_distinguished_from_route_promise() -> None:
    with run_loopback_server(ServerConfig(support_ranges=False)) as port:
        status, hdrs, body = _request(port, "/ignore-range", {"Range": "bytes=0-3", "Connection": "close"})
        assert status == 200
        assert hdrs.get("accept-ranges") == "none"
        assert body == PAYLOAD
        with pytest.raises(AssertionError, match="Expected 206 Partial Content"):
            audit_single_range_response(port, range_header="bytes=0-3", expected_start=0, expected_end=3)


def test_multiple_ranges_multipart_and_fallback() -> None:
    with run_loopback_server(ServerConfig(support_multipart=True)) as port:
        status, hdrs, body = _request(port, "/artifact.bin", {"Range": "bytes=0-3, 10-12", "Connection": "close"})
        assert status == 206
        assert int(hdrs["content-length"]) == len(body)
        assert hdrs["content-type"].startswith("multipart/byteranges;")
        raw_msg = (f"Content-Type: {hdrs['content-type']}\r\n\r\n").encode("ascii") + body
        parsed = BytesParser(policy=email_default).parsebytes(raw_msg)
        parts = parsed.get_payload()
        assert len(parts) == 2
        assert parts[0]["Content-Range"] == f"bytes 0-3/{len(PAYLOAD)}"
        assert parts[0].get_payload(decode=True) == PAYLOAD[0:4]
        assert parts[1]["Content-Range"] == f"bytes 10-12/{len(PAYLOAD)}"
        assert parts[1].get_payload(decode=True) == PAYLOAD[10:13]

    with run_loopback_server(ServerConfig(support_multipart=False)) as port:
        status, _, body = _request(port, "/artifact.bin", {"Range": "bytes=0-3, 10-12", "Connection": "close"})
        assert status == 200
        assert body == PAYLOAD


@pytest.mark.parametrize("bug_mode", ["off_by_one", "missing_content_range", "bad_content_length"])
def test_broken_range_servers_fail_audit(bug_mode: str) -> None:
    with run_loopback_server(ServerConfig(bug_mode=bug_mode)) as port:
        with pytest.raises(Exception):
            audit_single_range_response(port, range_header="bytes=0-4", expected_start=0, expected_end=4)


def test_stale_if_range_and_broken_416_mutations_fail() -> None:
    with run_loopback_server(ServerConfig(bug_mode="stale_if_range_206")) as port:
        with pytest.raises(AssertionError, match="Expected 200 OK fallback"):
            audit_stale_if_range_fallback(port)

    with run_loopback_server(ServerConfig(bug_mode="wrong_416")) as port:
        with pytest.raises(AssertionError):
            audit_unsatisfiable_416(port)
```
