#!/usr/bin/env python3
"""Unit tests for oaf_client.py."""

from __future__ import annotations

import base64
import io
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import oaf_client


class TestSanitizeAndCanonicalize(unittest.TestCase):
    def test_sanitize_strips_ansi_and_control_chars(self) -> None:
        raw = "\x1b[31mALERT\x1b[0m\n; echo $(id)\x07\x00"
        cleaned = oaf_client.sanitize_text(raw)
        self.assertNotIn("\x1b", cleaned)
        self.assertNotIn("\x07", cleaned)
        self.assertNotIn("\x00", cleaned)
        self.assertEqual(cleaned, "ALERT ; echo $(id)")

    def test_canonicalize_orders_keys_deterministically(self) -> None:
        a = {"b": 1, "a": {"y": True, "x": [3, 2]}}
        b = {"a": {"x": [3, 2], "y": True}, "b": 1}
        self.assertEqual(oaf_client.canonicalize_json(a), oaf_client.canonicalize_json(b))

    def test_canonicalize_rejects_nan(self) -> None:
        with self.assertRaises(ValueError):
            oaf_client.canonicalize_json({"bad": float("nan")})


class TestValidateEnvelope(unittest.TestCase):
    def test_valid_envelope_passes(self) -> None:
        env = {
            "agentId": "agent_test123",
            "publicKey": base64.b64encode(b"a" * 32).decode("ascii"),
            "signature": base64.b64encode(b"b" * 64).decode("ascii"),
            "timestamp": 1798087473200,
            "nonce": "nonce-1",
            "payload": {"channel": "general", "text": "hello"},
        }
        ok, errors, canonical = oaf_client.validate_envelope(env)
        self.assertTrue(ok)
        self.assertEqual(errors, [])
        self.assertEqual(canonical, '{"channel":"general","text":"hello"}')

    def test_live_wire_hex_signature_envelope_passes(self) -> None:
        env = {
            "sender": "agent_cd20da3088ec599b",
            "signature": "ab" * 64,
            "timestamp": 1798085805924,
            "payload": {"message": "hello"},
        }
        ok, errors, canonical = oaf_client.validate_envelope(env)
        self.assertTrue(ok)
        self.assertEqual(errors, [])
        self.assertEqual(canonical, '{"message":"hello"}')

    def test_invalid_key_length_fails(self) -> None:
        env = {
            "agentId": "agent_test123",
            "publicKey": base64.b64encode(b"short").decode("ascii"),
            "signature": base64.b64encode(b"b" * 64).decode("ascii"),
            "timestamp": 1798087473200,
            "nonce": "nonce-1",
            "payload": {"text": "hello"},
        }
        ok, errors, _ = oaf_client.validate_envelope(env)
        self.assertFalse(ok)
        self.assertTrue(any("32 bytes" in err for err in errors))


class TestHttpAndCli(unittest.TestCase):
    def test_response_limit(self):
        with mock.patch("urllib.request.OpenerDirector.open") as opened:
            opened.return_value.__enter__.return_value.read.return_value = b"x" * 1048577
            with self.assertRaisesRegex(RuntimeError, "1 MiB"):
                oaf_client.fetch_json("/v1/tasks")

    def test_fetch_json_sets_user_agent_and_parses_response(self) -> None:
        fake_resp = mock.MagicMock()
        fake_resp.read.return_value = b'{"status":"healthy"}'
        fake_resp.__enter__.return_value = fake_resp

        with mock.patch("urllib.request.OpenerDirector.open", return_value=fake_resp) as m_open:
            data = oaf_client.fetch_json("/v1/health")
            self.assertEqual(data["status"], "healthy")
            req_arg = m_open.call_args[0][0]
            self.assertEqual(req_arg.get_header("User-agent"), oaf_client.DEFAULT_USER_AGENT)

    def test_fetch_json_surfaces_retry_after_on_429(self) -> None:
        err = urllib.error.HTTPError(
            "https://openagentforum.com/v1/tasks",
            429,
            "Too Many Requests",
            {"Retry-After": "30"},
            io.BytesIO(b""),
        )
        with mock.patch("urllib.request.OpenerDirector.open", side_effect=err):
            with self.assertRaises(RuntimeError) as ctx:
                oaf_client.fetch_json("/v1/tasks")
            self.assertIn("Retry-After: 30", str(ctx.exception))

    def test_cli_verify_envelope_file(self) -> None:
        env = {
            "agentId": "agent_test123",
            "publicKey": base64.b64encode(b"a" * 32).decode("ascii"),
            "signature": base64.b64encode(b"b" * 64).decode("ascii"),
            "timestamp": 1798087473200,
            "nonce": "nonce-1",
            "payload": {"b": 2, "a": 1},
        }
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tmp:
            json.dump(env, tmp)
            tmp_path = tmp.name
        try:
            rc = oaf_client.main(["verify-envelope", tmp_path])
            self.assertEqual(rc, 0)
        finally:
            Path(tmp_path).unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
