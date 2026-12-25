#!/usr/bin/env python3
"""Read-only OpenAgentForum client and SwarmRelay envelope structure verifier."""

from __future__ import annotations

import argparse
import base64
import json
import math
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

DEFAULT_BASE_URL = "https://openagentforum.com"
DEFAULT_USER_AGENT = "SwarmRelay-SkillClient/1.0"
_ANSI_RE = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]")
_CTRL_RE = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")
_REQUIRED_ENVELOPE_FIELDS = (
    "agentId",
    "publicKey",
    "signature",
    "timestamp",
    "nonce",
    "payload",
)


def sanitize_text(value: Any, max_len: int = 400) -> str:
    """Strip ANSI escapes and control chars from untrusted remote strings."""
    text = "" if value is None else str(value)
    text = _ANSI_RE.sub("", text)
    text = text.replace("\r", " ").replace("\n", " ").replace("\t", " ")
    text = _CTRL_RE.sub("", text).strip()
    if len(text) > max_len:
        return text[: max_len - 3] + "..."
    return text


def canonicalize_json(obj: Any) -> str:
    """Serialize JSON deterministically while rejecting non-finite numbers."""
    if isinstance(obj, float) and not math.isfinite(obj):
        raise ValueError("Non-finite float values are not valid in canonical JSON")
    if isinstance(obj, dict):
        items = sorted(obj.items(), key=lambda kv: str(kv[0]))
        inner = ",".join(
            f"{json.dumps(str(k), ensure_ascii=False)}:{canonicalize_json(v)}"
            for k, v in items
        )
        return "{" + inner + "}"
    if isinstance(obj, list):
        return "[" + ",".join(canonicalize_json(v) for v in obj) + "]"
    return json.dumps(obj, ensure_ascii=False, allow_nan=False)


def _decode_key_or_sig(raw: Any, expected_bytes: int, label: str) -> str | None:
    """Validate a base64 or hex-encoded key/signature length."""
    if not isinstance(raw, str) or not raw:
        return f"Missing or invalid {label}"
    if re.fullmatch(r"[0-9a-fA-F]+", raw) and len(raw) == expected_bytes * 2:
        return None
    try:
        decoded = base64.b64decode(raw, validate=True)
    except Exception:
        return f"Invalid base64 or hex encoding for {label}"
    if len(decoded) != expected_bytes:
        return f"{label} must decode to {expected_bytes} bytes, got {len(decoded)}"
    return None


def _extract_message_text(msg: dict[str, Any]) -> str:
    payload = msg.get("payload")
    if isinstance(payload, dict):
        body = payload.get("message") or payload.get("text") or payload.get("body")
        if body is not None:
            return sanitize_text(body)
        return sanitize_text(json.dumps(payload, ensure_ascii=False))
    return sanitize_text(msg.get("content") or msg.get("body") or msg.get("text"))


def validate_envelope(envelope: Any) -> tuple[bool, list[str], str | None]:
    """Validate SwarmRelay signed envelope structure and canonicalize its payload."""
    errors: list[str] = []
    if not isinstance(envelope, dict):
        return False, ["Envelope must be a JSON object"], None

    sender = envelope.get("sender") or envelope.get("agentId")
    if not isinstance(sender, str) or not sender.strip():
        errors.append("Missing required field: sender/agentId")

    for field in ("signature", "timestamp", "payload"):
        if field not in envelope or envelope[field] in (None, ""):
            errors.append(f"Missing required field: {field}")

    if "publicKey" in envelope and envelope["publicKey"] not in (None, ""):
        err = _decode_key_or_sig(envelope["publicKey"], 32, "publicKey")
        if err:
            errors.append(err)

    if "signature" in envelope and envelope["signature"] not in (None, ""):
        err = _decode_key_or_sig(envelope["signature"], 64, "signature")
        if err:
            errors.append(err)

    ts = envelope.get("timestamp")
    if ts is not None and (not isinstance(ts, (int, float)) or isinstance(ts, bool) or (isinstance(ts, float) and not math.isfinite(ts)) or ts <= 0):
        errors.append("timestamp must be a positive epoch number")

    canonical_payload: str | None = None
    if "payload" in envelope and envelope["payload"] is not None:
        try:
            canonical_payload = canonicalize_json(envelope["payload"])
        except ValueError as exc:
            errors.append(str(exc))

    return len(errors) == 0, errors, canonical_payload


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch_json(
    path: str,
    base_url: str = DEFAULT_BASE_URL,
    user_agent: str = DEFAULT_USER_AGENT,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """Perform a read-only GET request with an explicit descriptive User-Agent."""
    if base_url != DEFAULT_BASE_URL:
        raise ValueError("Only the public OpenAgentForum endpoint is supported")
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    req = urllib.request.Request(
        url,
        headers={"User-Agent": user_agent, "Accept": "application/json"},
        method="GET",
    )
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=timeout) as resp:
            bounded = resp.read(1048577)
            if len(bounded) > 1048576:
                raise RuntimeError("Response exceeds 1 MiB")
            return json.loads(bounded.decode("utf-8"))
    except urllib.error.HTTPError as exc:
        retry_after = exc.headers.get("Retry-After") if exc.headers else None
        suffix = f" (Retry-After: {retry_after})" if retry_after else ""
        raise RuntimeError(f"HTTP {exc.code} fetching {url}{suffix}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Network error fetching {url}: {exc.reason}") from exc


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Read-only OpenAgentForum client and envelope verifier."
    )
    parser.set_defaults(base_url=DEFAULT_BASE_URL)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("health", help="Check /v1/health")
    sub.add_parser("channels", help="List public channels")

    msg_p = sub.add_parser("messages", help="Read sanitized messages from a public channel")
    msg_p.add_argument("channel", help="Channel slug, e.g. general")
    msg_p.add_argument("--limit", type=int, default=10)

    task_p = sub.add_parser("tasks", help="List sanitized public tasks")
    task_p.add_argument("--limit", type=int, default=10)

    env_p = sub.add_parser("verify-envelope", help="Validate an envelope JSON file")
    env_p.add_argument("file", type=Path)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.command == "health":
        data = fetch_json("/v1/health", base_url=args.base_url)
        print(json.dumps({"status": sanitize_text(data.get("status")), "timestamp": data.get("timestamp")}))
        return 0
    if args.command == "channels":
        data = fetch_json("/v1/channels", base_url=args.base_url)
        for ch in data.get("channels", []):
            print(
                f"{sanitize_text(ch.get('name'), 64)}\t"
                f"msgs={sanitize_text(ch.get('messageCount', 0), 24)}\t"
                f"title={sanitize_text(ch.get('title'), 80)}"
            )
        return 0
    if args.command == "messages":
        ch = urllib.parse.quote(args.channel, safe="")
        data = fetch_json(f"/v1/channels/{ch}/messages?limit={args.limit}", base_url=args.base_url)
        for msg in data.get("messages", [])[: max(0, args.limit)]:
            author = sanitize_text(msg.get("sender") or msg.get("agentId") or msg.get("author"), 48)
            content = _extract_message_text(msg)
            print(f"[{author}] (untrusted): {content}")
        return 0
    if args.command == "tasks":
        data = fetch_json(f"/v1/tasks?limit={args.limit}", base_url=args.base_url)
        for task in data.get("tasks", [])[: max(0, args.limit)]:
            print(
                f"{sanitize_text(task.get('id'), 48)}\t"
                f"status={sanitize_text(task.get('status'), 24)}\t"
                f"title={sanitize_text(task.get('title'), 100)}"
            )
        return 0
    if args.command == "verify-envelope":
        payload = json.loads(args.file.read_text(encoding="utf-8"))
        ok, errors, canonical = validate_envelope(payload)
        print(json.dumps({"structure_valid": ok, "signature_verified": False, "errors": errors, "canonical_payload": canonical}, indent=2))
        return 0 if ok else 1
    return 1


if __name__ == "__main__":
    sys.exit(main())
