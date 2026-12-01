# Local dotLottie 2.0 Bundle Validation Harness

This self-contained Python `pytest` module creates synthetic `.lottie` ZIP archives and validates them offline against dotLottie `2.0` packaging rules (`manifest.json`, `a/<id>.json`, `i/` image assets, `t/<id>.json` themes, `s/<id>.json` state machines, duplicate ZIP entry rejection, path safety, bounded member sizes, and explicit `1.0` rejection).

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `jsonschema==4.26.0` and `pytest==9.1.1`:

```bash
pip install jsonschema==4.26.0 pytest==9.1.1
pytest -W error -v test_dotlottie_bundle.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/dotlottie-bundle-validation/references/dotlottie-bundle-harness.md"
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
cp out/block1.py test_dotlottie_bundle.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import stat
from typing import Any
import warnings
import zipfile

import jsonschema
import pytest


MAX_MEMBERS = 500
MAX_MEMBER_BYTES = 16 * 1024 * 1024
MAX_TOTAL_BYTES = 64 * 1024 * 1024
CANONICAL_ID_RE = re.compile(r"^[A-Za-z0-9._-]+$")

MANIFEST_V2_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": ["version", "animations"],
    "properties": {
        "version": {"type": "string", "minLength": 1},
        "generator": {"type": "string"},
        "initial": {
            "type": "object",
            "properties": {
                "animation": {"type": "string", "minLength": 1},
                "stateMachine": {"type": "string", "minLength": 1},
            },
            "anyOf": [{"required": ["animation"]}, {"required": ["stateMachine"]}],
            "additionalProperties": False,
        },
        "animations": {
            "type": "array",
            "minItems": 1,
            "items": {
                "type": "object",
                "required": ["id"],
                "properties": {
                    "id": {"type": "string", "minLength": 1},
                    "themes": {"type": "array", "items": {"type": "string", "minLength": 1}},
                },
            },
        },
        "themes": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id"],
                "properties": {
                    "id": {"type": "string", "minLength": 1},
                    "animations": {"type": "array", "items": {"type": "string", "minLength": 1}},
                },
            },
        },
        "stateMachines": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id"],
                "properties": {"id": {"type": "string", "minLength": 1}},
            },
        },
        "states": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id"],
                "properties": {"id": {"type": "string", "minLength": 1}},
            },
        },
    },
}


@dataclass(frozen=True)
class BundleFinding:
    code: str
    severity: str
    message: str


@dataclass
class DotLottieAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED" | "UNSAFE_ARCHIVE"
    version: str | None = None
    animations: list[str] = field(default_factory=list)
    themes: list[str] = field(default_factory=list)
    state_machines: list[str] = field(default_factory=list)
    findings: list[BundleFinding] = field(default_factory=list)


def _canonical_v2_path(prefix: str, item_id: str, declared_file: Any) -> tuple[str | None, str | None]:
    if not CANONICAL_ID_RE.fullmatch(item_id) or item_id in (".", ".."):
        return None, f"Invalid dotLottie v2 identifier {item_id!r}"
    canonical = f"{prefix}/{item_id}.json"
    if declared_file is not None and declared_file != canonical:
        return None, f"Non-canonical v2 path {declared_file!r} for {item_id!r}; expected {canonical!r}"
    return canonical, None


def _resolve_i_asset(u_val: str, p_val: str) -> str | None:
    if "\\" in u_val or "\\" in p_val or "\x00" in u_val or "\x00" in p_val:
        return None
    raw = f"{u_val}{p_val}" if u_val else f"i/{p_val}"
    norm = posixpath.normpath(raw)
    if norm.startswith("i/") and len(norm) > 2 and ".." not in PurePosixPath(norm).parts:
        return norm
    norm_alt = posixpath.normpath(f"i/{p_val}")
    if norm_alt.startswith("i/") and len(norm_alt) > 2 and ".." not in PurePosixPath(norm_alt).parts:
        return norm_alt
    return None


def _read_bounded_member(zf: zipfile.ZipFile, info: zipfile.ZipInfo) -> bytes:
    if info.file_size > MAX_MEMBER_BYTES:
        raise ValueError(f"Archive member {info.filename!r} header size exceeds {MAX_MEMBER_BYTES}")
    data = zf.read(info)
    if len(data) > MAX_MEMBER_BYTES:
        raise ValueError(f"Archive member {info.filename!r} actual size exceeds {MAX_MEMBER_BYTES}")
    return data


def audit_dotlottie_bundle(path: Path) -> DotLottieAuditReport:
    if not path.is_file():
        return DotLottieAuditReport(status="INVALID_INPUT", findings=[BundleFinding("FILE_NOT_FOUND", "ERROR", str(path))])

    try:
        with zipfile.ZipFile(path, "r") as zf:
            infos = zf.infolist()
            if len(infos) > MAX_MEMBERS:
                return DotLottieAuditReport(
                    status="UNSAFE_ARCHIVE",
                    findings=[BundleFinding("TOO_MANY_MEMBERS", "ERROR", f"Member count {len(infos)} > {MAX_MEMBERS}")],
                )
            seen_names: dict[str, zipfile.ZipInfo] = {}
            findings: list[BundleFinding] = []
            total_size = 0
            for info in infos:
                name = info.filename
                if "\\" in name or name.startswith("/") or "\x00" in name or ".." in PurePosixPath(name).parts:
                    return DotLottieAuditReport(
                        status="UNSAFE_ARCHIVE",
                        findings=[BundleFinding("UNSAFE_ARCHIVE_PATH", "ERROR", f"Unsafe path {name!r}")],
                    )
                if stat.S_ISLNK((info.external_attr >> 16) & 0o170000):
                    return DotLottieAuditReport(
                        status="UNSAFE_ARCHIVE",
                        findings=[BundleFinding("UNSAFE_SYMLINK_MEMBER", "ERROR", f"Symlink disallowed: {name!r}")],
                    )
                if info.file_size > MAX_MEMBER_BYTES:
                    return DotLottieAuditReport(
                        status="UNSAFE_ARCHIVE",
                        findings=[BundleFinding("MEMBER_SIZE_EXCEEDED", "ERROR", f"Member {name!r} too large ({info.file_size} B)")],
                    )
                total_size += info.file_size
                if total_size > MAX_TOTAL_BYTES:
                    return DotLottieAuditReport(
                        status="UNSAFE_ARCHIVE",
                        findings=[BundleFinding("TOTAL_SIZE_EXCEEDED", "ERROR", f"Total archive size exceeds {MAX_TOTAL_BYTES} B")],
                    )
                if name in seen_names:
                    findings.append(BundleFinding("DUPLICATE_ARCHIVE_ENTRY", "ERROR", f"Duplicate ZIP entry {name!r}"))
                seen_names[name] = info

            if "manifest.json" not in seen_names:
                findings.append(BundleFinding("MISSING_MANIFEST", "ERROR", "Archive root missing manifest.json"))
                return DotLottieAuditReport(status="FAIL", findings=findings)

            try:
                manifest = json.loads(_read_bounded_member(zf, seen_names["manifest.json"]).decode("utf-8"))
                jsonschema.validate(instance=manifest, schema=MANIFEST_V2_SCHEMA)
            except (UnicodeDecodeError, json.JSONDecodeError, jsonschema.ValidationError) as exc:
                return DotLottieAuditReport(
                    status="INVALID_INPUT",
                    findings=[BundleFinding("INVALID_MANIFEST_JSON", "ERROR", str(exc))],
                )

            version = str(manifest["version"]).strip()
            if version.startswith("1"):
                return DotLottieAuditReport(
                    status="UNSUPPORTED",
                    version=version,
                    findings=[
                        BundleFinding(
                            "UNSUPPORTED_DOTLOTTIE_V1",
                            "ERROR",
                            f"dotLottie version {version!r} uses legacy v1.0 layout (animations/); this validator supports dotLottie 2.0 only",
                        )
                    ],
                )
            if version not in ("2", "2.0"):
                return DotLottieAuditReport(
                    status="UNSUPPORTED",
                    version=version,
                    findings=[BundleFinding("UNSUPPORTED_DOTLOTTIE_VERSION", "ERROR", f"Unsupported dotLottie version {version!r}")],
                )

            anim_ids: list[str] = []
            seen_anim_ids: set[str] = set()
            anim_theme_refs: list[tuple[str, str]] = []
            for entry in manifest["animations"]:
                aid = entry["id"]
                if aid in seen_anim_ids:
                    findings.append(BundleFinding("DUPLICATE_ANIMATION_ID", "ERROR", f"Duplicate animation id {aid!r}"))
                    continue
                seen_anim_ids.add(aid)
                anim_ids.append(aid)
                for tid_ref in entry.get("themes", []):
                    anim_theme_refs.append((aid, tid_ref))
                expected_anim_path, path_err = _canonical_v2_path("a", aid, entry.get("file"))
                if path_err or expected_anim_path is None:
                    findings.append(BundleFinding("NON_CANONICAL_ANIMATION_PATH", "ERROR", path_err or "invalid path"))
                    continue
                if expected_anim_path not in seen_names:
                    findings.append(
                        BundleFinding("MISSING_ANIMATION_FILE", "ERROR", f"Declared animation {aid!r} missing at {expected_anim_path!r}")
                    )
                    continue
                try:
                    anim_obj = json.loads(_read_bounded_member(zf, seen_names[expected_anim_path]).decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                    findings.append(BundleFinding("INVALID_ANIMATION_JSON", "ERROR", f"{expected_anim_path}: {exc}"))
                    continue
                if not isinstance(anim_obj, dict) or not {"v", "fr", "ip", "op", "layers"} <= set(anim_obj):
                    findings.append(BundleFinding("INVALID_LOTTIE_PAYLOAD", "ERROR", f"{expected_anim_path} missing core Lottie keys"))
                    continue
                assets = anim_obj.get("assets", [])
                if not isinstance(assets, list):
                    findings.append(BundleFinding("INVALID_LOTTIE_ASSETS", "ERROR", f"{expected_anim_path} assets must be an array"))
                    continue
                for idx, asset in enumerate(assets):
                    if not isinstance(asset, dict):
                        findings.append(BundleFinding("INVALID_LOTTIE_ASSETS", "ERROR", f"{expected_anim_path} assets[{idx}] must be an object"))
                        continue
                    p_val = asset.get("p")
                    if p_val is None:
                        continue
                    if not isinstance(p_val, str):
                        findings.append(BundleFinding("INVALID_LOTTIE_ASSETS", "ERROR", f"{expected_anim_path} assets[{idx}].p must be string"))
                        continue
                    if asset.get("e") == 1 or p_val.startswith("data:"):
                        continue
                    if p_val.startswith(("http://", "https://")):
                        findings.append(BundleFinding("EXTERNAL_ASSET_DISALLOWED", "ERROR", f"{expected_anim_path} asset {p_val!r} uses remote URL"))
                        continue
                    u_val = asset.get("u") or ""
                    if not isinstance(u_val, str):
                        findings.append(BundleFinding("INVALID_LOTTIE_ASSETS", "ERROR", f"{expected_anim_path} assets[{idx}].u must be string"))
                        continue
                    resolved_asset = _resolve_i_asset(u_val, p_val)
                    if resolved_asset is None or resolved_asset not in seen_names:
                        findings.append(
                            BundleFinding("MISSING_ASSET_FILE", "ERROR", f"{expected_anim_path} references missing i/ asset {p_val!r}")
                        )

            theme_ids: list[str] = []
            seen_theme_ids: set[str] = set()
            for th in manifest.get("themes", []):
                tid = th["id"]
                if tid in seen_theme_ids:
                    findings.append(BundleFinding("DUPLICATE_THEME_ID", "ERROR", f"Duplicate theme id {tid!r}"))
                    continue
                seen_theme_ids.add(tid)
                theme_ids.append(tid)
                for ref_aid in th.get("animations", []):
                    if ref_aid not in seen_anim_ids:
                        findings.append(BundleFinding("MISSING_THEME_ANIMATION_REF", "ERROR", f"Theme {tid!r} references missing animation {ref_aid!r}"))
                t_path, path_err = _canonical_v2_path("t", tid, th.get("file"))
                if path_err or t_path is None:
                    findings.append(BundleFinding("NON_CANONICAL_THEME_PATH", "ERROR", path_err or "invalid path"))
                    continue
                if t_path not in seen_names:
                    findings.append(BundleFinding("MISSING_THEME_FILE", "ERROR", f"Declared theme {tid!r} missing at {t_path!r}"))
                else:
                    try:
                        th_obj = json.loads(_read_bounded_member(zf, seen_names[t_path]).decode("utf-8"))
                    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                        findings.append(BundleFinding("INVALID_THEME_JSON", "ERROR", f"{t_path}: {exc}"))
                    else:
                        if not isinstance(th_obj, dict) or not isinstance(th_obj.get("rules"), list):
                            findings.append(BundleFinding("INVALID_THEME_PAYLOAD", "ERROR", f"{t_path} must be a theme JSON object with 'rules' list"))

            for aid, tid_ref in anim_theme_refs:
                if tid_ref not in seen_theme_ids:
                    findings.append(BundleFinding("MISSING_ANIMATION_THEME_REF", "ERROR", f"Animation {aid!r} references missing theme {tid_ref!r}"))

            sm_entries = manifest.get("stateMachines", []) or manifest.get("states", [])
            sm_ids: list[str] = []
            seen_sm_ids: set[str] = set()
            for sm in sm_entries:
                sid = sm["id"]
                if sid in seen_sm_ids:
                    findings.append(BundleFinding("DUPLICATE_STATE_MACHINE_ID", "ERROR", f"Duplicate state machine id {sid!r}"))
                    continue
                seen_sm_ids.add(sid)
                sm_ids.append(sid)
                s_path, path_err = _canonical_v2_path("s", sid, sm.get("file"))
                if path_err or s_path is None:
                    findings.append(BundleFinding("NON_CANONICAL_STATE_MACHINE_PATH", "ERROR", path_err or "invalid path"))
                    continue
                if s_path not in seen_names:
                    findings.append(BundleFinding("MISSING_STATE_MACHINE_FILE", "ERROR", f"Declared state machine {sid!r} missing at {s_path!r}"))
                else:
                    try:
                        sm_obj = json.loads(_read_bounded_member(zf, seen_names[s_path]).decode("utf-8"))
                    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                        findings.append(BundleFinding("INVALID_STATE_MACHINE_JSON", "ERROR", f"{s_path}: {exc}"))
                    else:
                        if not isinstance(sm_obj, dict) or not {"initial", "states"} <= set(sm_obj) or not isinstance(sm_obj.get("states"), (dict, list)):
                            findings.append(BundleFinding("INVALID_STATE_MACHINE_PAYLOAD", "ERROR", f"{s_path} must be a state machine object with 'initial' and 'states'"))

            initial = manifest.get("initial")
            if isinstance(initial, dict):
                init_anim = initial.get("animation")
                init_sm = initial.get("stateMachine")
                if init_anim is not None and init_anim not in seen_anim_ids:
                    findings.append(BundleFinding("INVALID_INITIAL_REF", "ERROR", f"manifest.initial.animation {init_anim!r} matches no declared animation"))
                if init_sm is not None and init_sm not in seen_sm_ids:
                    findings.append(BundleFinding("INVALID_INITIAL_REF", "ERROR", f"manifest.initial.stateMachine {init_sm!r} matches no declared stateMachine"))

            return DotLottieAuditReport(
                status="FAIL" if findings else "PASS",
                version=version,
                animations=anim_ids,
                themes=theme_ids,
                state_machines=sm_ids,
                findings=findings,
            )
    except zipfile.BadZipFile as exc:
        return DotLottieAuditReport(status="INVALID_INPUT", findings=[BundleFinding("BAD_ZIP", "ERROR", str(exc))])


def _minimal_lottie_json(*, asset_name: str | None = None) -> bytes:
    obj: dict[str, Any] = {"v": "5.7.4", "fr": 30, "ip": 0, "op": 60, "w": 100, "h": 100, "layers": []}
    if asset_name is not None:
        obj["assets"] = [{"id": "img_0", "w": 1, "h": 1, "u": "i/", "p": asset_name, "e": 0}]
    return json.dumps(obj).encode("utf-8")


def _write_lottie(path: Path, entries: list[tuple[str, bytes]], *, allow_duplicates: bool = False) -> Path:
    with warnings.catch_warnings():
        if allow_duplicates:
            warnings.simplefilter("ignore", UserWarning)
        with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for name, data in entries:
                zf.writestr(name, data)
    return path


def test_valid_dotlottie_20_with_assets_themes_and_states(tmp_path: Path) -> None:
    manifest = {
        "version": "2.0",
        "initial": {"animation": "hero"},
        "animations": [{"id": "hero"}],
        "themes": [{"id": "dark"}],
        "stateMachines": [{"id": "toggle"}],
    }
    bundle = _write_lottie(
        tmp_path / "valid.lottie",
        [
            ("manifest.json", json.dumps(manifest).encode("utf-8")),
            ("a/hero.json", _minimal_lottie_json(asset_name="badge.png")),
            ("i/badge.png", b"\x89PNG\r\n\x1a\n"),
            ("t/dark.json", b'{"rules":[]}'),
            ("s/toggle.json", b'{"initial":"idle","states":{}}'),
        ],
    )
    report = audit_dotlottie_bundle(bundle)
    assert report.status == "PASS", report.findings
    assert report.version == "2.0"
    assert report.animations == ["hero"]
    assert report.themes == ["dark"]
    assert report.state_machines == ["toggle"]


def test_missing_declared_animation_and_asset_and_theme_fail(tmp_path: Path) -> None:
    manifest = {
        "version": "2.0",
        "animations": [{"id": "hero"}, {"id": "ghost"}],
        "themes": [{"id": "missing_theme"}],
        "stateMachines": [{"id": "missing_sm"}],
    }
    bundle = _write_lottie(
        tmp_path / "broken.lottie",
        [
            ("manifest.json", json.dumps(manifest).encode("utf-8")),
            ("a/hero.json", _minimal_lottie_json(asset_name="absent.png")),
        ],
    )
    report = audit_dotlottie_bundle(bundle)
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"MISSING_ANIMATION_FILE", "MISSING_ASSET_FILE", "MISSING_THEME_FILE", "MISSING_STATE_MACHINE_FILE"} <= codes


def test_dotlottie_v1_rejected_as_unsupported(tmp_path: Path) -> None:
    manifest_v1 = {"version": "1.0", "animations": [{"id": "legacy"}]}
    bundle = _write_lottie(
        tmp_path / "v1.lottie",
        [
            ("manifest.json", json.dumps(manifest_v1).encode("utf-8")),
            ("animations/legacy.json", _minimal_lottie_json()),
        ],
    )
    report = audit_dotlottie_bundle(bundle)
    assert report.status == "UNSUPPORTED"
    assert "UNSUPPORTED_DOTLOTTIE_V1" in {f.code for f in report.findings}


def test_duplicate_zip_entries_unsafe_path_and_bad_zip(tmp_path: Path) -> None:
    manifest = {"version": "2.0", "animations": [{"id": "hero"}]}
    dup_bundle = _write_lottie(
        tmp_path / "dup.lottie",
        [
            ("manifest.json", json.dumps(manifest).encode("utf-8")),
            ("a/hero.json", _minimal_lottie_json()),
            ("a/hero.json", _minimal_lottie_json()),
        ],
        allow_duplicates=True,
    )
    dup_report = audit_dotlottie_bundle(dup_bundle)
    assert dup_report.status == "FAIL"
    assert "DUPLICATE_ARCHIVE_ENTRY" in {f.code for f in dup_report.findings}

    trav_bundle = _write_lottie(
        tmp_path / "trav.lottie",
        [("manifest.json", json.dumps(manifest).encode("utf-8")), ("../escape.json", b"{}")],
    )
    assert audit_dotlottie_bundle(trav_bundle).status == "UNSAFE_ARCHIVE"

    bad = tmp_path / "corrupt.lottie"
    bad.write_bytes(b"NOT_A_DOTLOTTIE_ZIP")
    assert audit_dotlottie_bundle(bad).status == "INVALID_INPUT"


def test_initial_object_missing_ref_duplicate_theme_sm_and_bad_assets_fail(tmp_path: Path) -> None:
    bad_initial = {
        "version": "2.0",
        "initial": {"animation": "missing", "stateMachine": "missing_sm"},
        "animations": [{"id": "hero"}],
        "themes": [{"id": "dark"}, {"id": "dark"}],
        "stateMachines": [{"id": "sm1"}, {"id": "sm1"}],
    }
    bad_lottie = json.dumps({"v": "5.7.4", "fr": 30, "ip": 0, "op": 60, "layers": [], "assets": ["not-an-object"]}).encode("utf-8")
    bundle = _write_lottie(
        tmp_path / "bad_v2.lottie",
        [
            ("manifest.json", json.dumps(bad_initial).encode("utf-8")),
            ("a/hero.json", bad_lottie),
            ("t/dark.json", b'{"rules":[]}'),
            ("s/sm1.json", b'{"not_a_sm":true}'),
        ],
    )
    report = audit_dotlottie_bundle(bundle)
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"INVALID_INITIAL_REF", "DUPLICATE_THEME_ID", "DUPLICATE_STATE_MACHINE_ID", "INVALID_LOTTIE_ASSETS", "INVALID_STATE_MACHINE_PAYLOAD"} <= codes
```
