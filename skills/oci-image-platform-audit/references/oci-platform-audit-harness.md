# Local OCI Image Platform Audit Harness

This self-contained Python `pytest` module builds synthetic OCI Image Layout v1.1.1 directories on disk and verifies path-contained regular-file reads (for `oci-layout`, `index.json`, and `blobs/sha256/*` with read-boundary byte caps), media types, blob digests and sizes (including non-image artifact config/layer blobs), index `platform` vs. image config `os`/`architecture`/`variant` alignment, duplicate platform selection, non-image artifact descriptors, and digest-vs-authenticity limits without container execution.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `jsonschema==4.26.0` and `pytest==9.1.1`:

```bash
pip install jsonschema==4.26.0 pytest==9.1.1
pytest -W error -v test_oci_platform_audit.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/oci-image-platform-audit/references/oci-platform-audit-harness.md"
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
cp out/block1.py test_oci_platform_audit.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import errno
import hashlib
import json
import os
from pathlib import Path
import re
import stat
from typing import Any, BinaryIO

import jsonschema
import pytest


OCI_INDEX_MT = "application/vnd.oci.image.index.v1+json"
OCI_MANIFEST_MT = "application/vnd.oci.image.manifest.v1+json"
OCI_CONFIG_MT = "application/vnd.oci.image.config.v1+json"
OCI_EMPTY_MT = "application/vnd.oci.empty.v1+json"
OCI_LAYER_TAR_GZIP_MT = "application/vnd.oci.image.layer.v1.tar+gzip"

MAX_META_BYTES = 4 * 1024 * 1024
MAX_BLOB_BYTES = 64 * 1024 * 1024
BLOB_READ_CHUNK_BYTES = 64 * 1024
SHA256_RE = re.compile(r"^sha256:([0-9a-f]{64})$")


class PathSafetyError(ValueError):
    """Raised when a layout metadata or blob path violates containment or regular-file checks."""


class BoundedReadLimitError(ValueError):
    """Raised when a metadata or blob read exceeds its declared byte limit at the read boundary."""


INDEX_SCHEMA = {
    "type": "object",
    "required": ["schemaVersion", "manifests"],
    "properties": {
        "schemaVersion": {"const": 2},
        "mediaType": {"type": "string"},
        "manifests": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["mediaType", "digest", "size"],
                "properties": {
                    "mediaType": {"type": "string"},
                    "digest": {"type": "string"},
                    "size": {"type": "integer", "minimum": 0},
                    "platform": {
                        "type": "object",
                        "required": ["architecture", "os"],
                        "properties": {
                            "architecture": {"type": "string"},
                            "os": {"type": "string"},
                            "variant": {"type": "string"},
                        },
                    },
                },
            },
        },
    },
}


@dataclass(frozen=True)
class AuditFinding:
    code: str
    severity: str  # "ERROR" | "WARN"
    message: str


@dataclass
class OciAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    runnable_platforms: list[str] = field(default_factory=list)
    non_image_artifacts: list[str] = field(default_factory=list)
    findings: list[AuditFinding] = field(default_factory=list)
    trust_boundary_note: str = (
        "Digest verification proves internal OCI content integrity only; it does not prove publisher authenticity or signature trust."
    )


def _open_contained_regular_file(layout_dir: Path, rel_parts: tuple[str, ...]) -> BinaryIO:
    layout_root = Path(os.path.realpath(layout_dir))
    cur = layout_dir
    for idx, part in enumerate(rel_parts):
        cur = cur / part
        if cur.is_symlink() or (hasattr(cur, "is_junction") and cur.is_junction()):
            raise PathSafetyError(f"Refusing symlink/junction path component: {cur.name}")
        resolved = Path(os.path.realpath(cur))
        expected = layout_root.joinpath(*rel_parts[: idx + 1])
        if resolved != expected or not resolved.is_relative_to(layout_root) or resolved == layout_root:
            raise PathSafetyError(f"Path escapes layout root: {cur.name}")

    target = layout_root.joinpath(*rel_parts)
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0)
    try:
        fd = os.open(target, flags)
    except OSError as exc:
        if exc.errno == errno.ENOENT:
            raise FileNotFoundError(str(target)) from exc
        if exc.errno == getattr(errno, "ELOOP", -1):
            raise PathSafetyError(f"Refusing symlink target: {target.name}") from exc
        if exc.errno in (errno.EISDIR, errno.EACCES) and target.is_dir():
            raise PathSafetyError(f"Refusing non-regular file (directory): {target.name}") from exc
        raise PathSafetyError(f"Cannot safely open regular file {target.name}: {exc}") from exc

    try:
        st = os.fstat(fd)
        if not stat.S_ISREG(st.st_mode):
            raise PathSafetyError(f"Refusing non-regular file: {target.name}")
        return os.fdopen(fd, "rb")
    except BaseException:
        os.close(fd)
        raise


def _read_contained_bounded_bytes(layout_dir: Path, rel_parts: tuple[str, ...], limit: int) -> bytes:
    with _open_contained_regular_file(layout_dir, rel_parts) as fh:
        data = fh.read(limit + 1)
    if len(data) > limit:
        raise BoundedReadLimitError(
            f"File {'/'.join(rel_parts)} exceeds bounded read limit (> {limit} bytes)"
        )
    return data


def _stream_contained_bounded_sha256(layout_dir: Path, rel_parts: tuple[str, ...], limit: int) -> tuple[int, str]:
    hasher = hashlib.sha256()
    total = 0
    with _open_contained_regular_file(layout_dir, rel_parts) as fh:
        while True:
            remaining = (limit + 1) - total
            chunk = fh.read(min(BLOB_READ_CHUNK_BYTES, remaining))
            if not chunk:
                break
            total += len(chunk)
            if total > limit:
                raise BoundedReadLimitError(
                    f"Blob {'/'.join(rel_parts)} exceeds bounded read limit (> {limit} bytes)"
                )
            hasher.update(chunk)
    return total, "sha256:" + hasher.hexdigest()


def _parse_sha256_digest(digest: Any) -> tuple[str | None, str | None]:
    if not isinstance(digest, str) or ":" not in digest:
        return None, "INVALID_INPUT"
    if not digest.startswith("sha256:"):
        return None, "UNSUPPORTED"
    m = SHA256_RE.fullmatch(digest)
    if not m:
        return None, "INVALID_INPUT"
    return m.group(1), None


def _verify_descriptor_blob(
    layout_dir: Path,
    desc: Any,
    label: str,
    *,
    max_bytes: int = MAX_BLOB_BYTES,
    return_bytes: bool = False,
) -> tuple[bytes | None, AuditFinding | None, str | None]:
    if not isinstance(desc, dict):
        return None, AuditFinding("INVALID_DESCRIPTOR", "ERROR", f"{label} descriptor must be a JSON object"), "INVALID_INPUT"
    digest = desc.get("digest")
    expected_size = desc.get("size")
    if isinstance(expected_size, bool) or not isinstance(expected_size, int) or expected_size < 0:
        return None, AuditFinding("MALFORMED_DESCRIPTOR_SIZE", "ERROR", f"{label} has invalid size {expected_size!r}"), "INVALID_INPUT"
    digest_hex, status_err = _parse_sha256_digest(digest)
    if status_err == "UNSUPPORTED":
        return None, AuditFinding("UNSUPPORTED_DIGEST_ALG", "ERROR", f"{label} uses non-sha256 digest {digest!r}"), "UNSUPPORTED"
    if status_err is not None or digest_hex is None:
        return None, AuditFinding("MALFORMED_DIGEST", "ERROR", f"{label} has malformed digest {digest!r}"), "INVALID_INPUT"

    rel_parts = ("blobs", "sha256", digest_hex)
    try:
        if return_bytes:
            data = _read_contained_bounded_bytes(layout_dir, rel_parts, max_bytes)
            actual_size = len(data)
            actual_digest = "sha256:" + hashlib.sha256(data).hexdigest()
        else:
            actual_size, actual_digest = _stream_contained_bounded_sha256(layout_dir, rel_parts, max_bytes)
            data = None
    except FileNotFoundError:
        return None, AuditFinding("MISSING_BLOB", "ERROR", f"{label} references missing blob {digest}"), None
    except PathSafetyError as exc:
        return None, AuditFinding("UNSAFE_BLOB_PATH", "ERROR", f"{label}: {exc}"), "INVALID_INPUT"
    except BoundedReadLimitError as exc:
        return None, AuditFinding("BLOB_TOO_LARGE", "ERROR", str(exc)), "UNSUPPORTED"

    if actual_size != expected_size:
        return None, AuditFinding("SIZE_MISMATCH", "ERROR", f"{label} declared size {expected_size}, actual {actual_size}"), None
    if actual_digest != digest:
        return None, AuditFinding("DIGEST_MISMATCH", "ERROR", f"{label} digest mismatch: expected {digest}, got {actual_digest}"), None
    return data, None, None


def _is_non_image_artifact_descriptor(desc: dict[str, Any], manifest: dict[str, Any] | None) -> bool:
    plat = desc.get("platform")
    if isinstance(plat, dict) and plat.get("os") == "unknown" and plat.get("architecture") == "unknown":
        return True
    if desc.get("artifactType"):
        return True
    if isinstance(manifest, dict):
        if manifest.get("artifactType"):
            return True
        cfg = manifest.get("config")
        if isinstance(cfg, dict) and cfg.get("mediaType") == OCI_EMPTY_MT:
            return True
    return False


def _verify_manifest_blobs(
    layout_dir: Path,
    manifest: dict[str, Any],
    label: str,
    *,
    is_artifact: bool,
    findings: list[AuditFinding],
) -> tuple[bytes | None, OciAuditReport | None, bool]:
    cfg_bytes: bytes | None = None
    cfg_desc = manifest.get("config")
    if not is_artifact:
        if not isinstance(cfg_desc, dict) or cfg_desc.get("mediaType") != OCI_CONFIG_MT:
            findings.append(AuditFinding("INVALID_CONFIG_DESCRIPTOR", "ERROR", f"{label} config missing or wrong mediaType"))
            return None, None, False
        cfg_bytes, cfg_err, cfg_status = _verify_descriptor_blob(
            layout_dir, cfg_desc, f"{label}.config", max_bytes=MAX_META_BYTES, return_bytes=True
        )
        if cfg_status is not None and cfg_err is not None:
            return None, OciAuditReport(status=cfg_status, findings=[cfg_err]), False
        if cfg_err is not None or cfg_bytes is None:
            if cfg_err is not None:
                findings.append(cfg_err)
            return None, None, False
    elif cfg_desc is not None:
        _, cfg_err, cfg_status = _verify_descriptor_blob(
            layout_dir, cfg_desc, f"{label}.config", max_bytes=MAX_BLOB_BYTES, return_bytes=False
        )
        if cfg_status is not None and cfg_err is not None:
            return None, OciAuditReport(status=cfg_status, findings=[cfg_err]), False
        if cfg_err is not None:
            findings.append(cfg_err)
            return None, None, False

    layers = manifest.get("layers")
    if layers is None:
        if not is_artifact:
            findings.append(AuditFinding("INVALID_LAYERS_LIST", "ERROR", f"{label}.layers must be a JSON array"))
            return None, None, False
        return cfg_bytes, None, True
    if not isinstance(layers, list):
        findings.append(AuditFinding("INVALID_LAYERS_LIST", "ERROR", f"{label}.layers must be a JSON array"))
        return None, None, False

    blobs_ok = True
    for j, layer in enumerate(layers):
        _, layer_err, layer_status = _verify_descriptor_blob(
            layout_dir, layer, f"{label}.layers[{j}]", max_bytes=MAX_BLOB_BYTES, return_bytes=False
        )
        if layer_status is not None and layer_err is not None:
            return None, OciAuditReport(status=layer_status, findings=[layer_err]), False
        if layer_err is not None:
            findings.append(layer_err)
            blobs_ok = False
    return cfg_bytes, None, blobs_ok


def audit_oci_layout(layout_dir: Path) -> OciAuditReport:
    if not layout_dir.exists() or not layout_dir.is_dir():
        return OciAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("MISSING_LAYOUT_FILES", "ERROR", "Directory missing oci-layout or index.json")],
        )
    try:
        layout_raw = _read_contained_bounded_bytes(layout_dir, ("oci-layout",), MAX_META_BYTES)
        index_raw = _read_contained_bounded_bytes(layout_dir, ("index.json",), MAX_META_BYTES)
    except FileNotFoundError:
        return OciAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("MISSING_LAYOUT_FILES", "ERROR", "Directory missing oci-layout or index.json")],
        )
    except PathSafetyError as exc:
        return OciAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("UNSAFE_METADATA_PATH", "ERROR", str(exc))],
        )
    except BoundedReadLimitError as exc:
        return OciAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("METADATA_TOO_LARGE", "ERROR", str(exc))],
        )

    try:
        layout_meta = json.loads(layout_raw)
        index_obj = json.loads(index_raw)
        if not isinstance(layout_meta, dict):
            raise ValueError("oci-layout must be a JSON object")
        jsonschema.validate(instance=index_obj, schema=INDEX_SCHEMA)
    except (ValueError, json.JSONDecodeError, jsonschema.ValidationError) as exc:
        return OciAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("INVALID_INDEX_OR_LAYOUT", "ERROR", str(exc))],
        )

    if layout_meta.get("imageLayoutVersion") != "1.0.0":
        return OciAuditReport(
            status="UNSUPPORTED",
            findings=[AuditFinding("UNSUPPORTED_LAYOUT_VERSION", "ERROR", f"Unsupported imageLayoutVersion: {layout_meta.get('imageLayoutVersion')!r}")],
        )

    idx_mt = index_obj.get("mediaType")
    if idx_mt is not None and idx_mt != OCI_INDEX_MT:
        return OciAuditReport(
            status="UNSUPPORTED",
            findings=[AuditFinding("UNSUPPORTED_INDEX_MEDIA_TYPE", "ERROR", f"Expected {OCI_INDEX_MT}, got {idx_mt!r}")],
        )

    findings: list[AuditFinding] = []
    seen_platforms: dict[tuple[str, str, str], str] = {}
    runnable_platforms: list[str] = []
    non_image_artifacts: list[str] = []

    for i, desc in enumerate(index_obj["manifests"]):
        label = f"index.manifests[{i}]"
        if desc.get("mediaType") == OCI_INDEX_MT:
            return OciAuditReport(
                status="UNSUPPORTED",
                findings=[AuditFinding("UNSUPPORTED_NESTED_INDEX", "ERROR", f"{label} references a nested OCI index; only flat image indexes are supported")],
            )
        m_bytes, blob_err, status_override = _verify_descriptor_blob(
            layout_dir, desc, label, max_bytes=MAX_META_BYTES, return_bytes=True
        )
        if status_override is not None and blob_err is not None:
            return OciAuditReport(status=status_override, findings=[blob_err])
        if blob_err is not None or m_bytes is None:
            if blob_err is not None:
                findings.append(blob_err)
            continue

        try:
            manifest = json.loads(m_bytes)
        except json.JSONDecodeError as exc:
            findings.append(AuditFinding("INVALID_MANIFEST_JSON", "ERROR", f"{label} invalid JSON: {exc}"))
            continue
        if not isinstance(manifest, dict):
            findings.append(AuditFinding("INVALID_MANIFEST_OBJECT", "ERROR", f"{label} manifest must be a JSON object"))
            continue

        is_artifact = _is_non_image_artifact_descriptor(desc, manifest)
        if not is_artifact and (desc.get("mediaType") != OCI_MANIFEST_MT or manifest.get("mediaType") != OCI_MANIFEST_MT):
            findings.append(
                AuditFinding(
                    "UNEXPECTED_MANIFEST_MEDIA_TYPE",
                    "ERROR",
                    f"{label} index mediaType={desc.get('mediaType')!r}, manifest mediaType={manifest.get('mediaType')!r}",
                )
            )
            continue

        cfg_bytes, early_report, blobs_ok = _verify_manifest_blobs(
            layout_dir, manifest, label, is_artifact=is_artifact, findings=findings
        )
        if early_report is not None:
            return early_report

        if is_artifact:
            if blobs_ok:
                non_image_artifacts.append(desc["digest"])
            continue

        if cfg_bytes is None:
            continue

        try:
            cfg = json.loads(cfg_bytes)
        except json.JSONDecodeError as exc:
            findings.append(AuditFinding("INVALID_CONFIG_JSON", "ERROR", f"{label} config invalid JSON: {exc}"))
            continue
        if not isinstance(cfg, dict):
            findings.append(AuditFinding("INVALID_CONFIG_OBJECT", "ERROR", f"{label} config must be a JSON object"))
            continue

        plat = desc.get("platform")
        if not isinstance(plat, dict):
            findings.append(AuditFinding("MISSING_INDEX_PLATFORM", "ERROR", f"{label} runnable manifest missing optional descriptor platform metadata required by multi-arch policy"))
            continue

        idx_os, idx_arch, idx_var = plat.get("os"), plat.get("architecture"), plat.get("variant", "")
        cfg_os, cfg_arch, cfg_var = cfg.get("os"), cfg.get("architecture"), cfg.get("variant", "")
        if (idx_os, idx_arch, idx_var) != (cfg_os, cfg_arch, cfg_var):
            findings.append(
                AuditFinding(
                    "PLATFORM_CONFIG_MISMATCH",
                    "ERROR",
                    f"{label} index platform {(idx_os, idx_arch, idx_var)} != config {(cfg_os, cfg_arch, cfg_var)}",
                )
            )

        plat_key = (str(idx_os), str(idx_arch), str(idx_var))
        plat_str = f"{idx_os}/{idx_arch}" + (f"/{idx_var}" if idx_var else "")
        if plat_key in seen_platforms:
            findings.append(
                AuditFinding(
                    "AMBIGUOUS_PLATFORM",
                    "ERROR",
                    f"Duplicate runnable descriptor for platform {plat_str}: {seen_platforms[plat_key]} and {desc['digest']}",
                )
            )
        else:
            seen_platforms[plat_key] = desc["digest"]
            runnable_platforms.append(plat_str)

    return OciAuditReport(
        status="FAIL" if any(f.severity == "ERROR" for f in findings) else "PASS",
        runnable_platforms=runnable_platforms,
        non_image_artifacts=non_image_artifacts,
        findings=findings,
    )


def _write_blob(layout: Path, content: bytes) -> dict[str, Any]:
    blobs = layout / "blobs" / "sha256"
    blobs.mkdir(parents=True, exist_ok=True)
    digest_hex = hashlib.sha256(content).hexdigest()
    (blobs / digest_hex).write_bytes(content)
    return {"digest": f"sha256:{digest_hex}", "size": len(content)}


def _add_image_to_layout(
    layout: Path,
    *,
    index_os: str,
    index_arch: str,
    config_os: str,
    config_arch: str,
    index_variant: str | None = None,
    config_variant: str | None = None,
    tag_bytes: bytes = b"layer",
) -> dict[str, Any]:
    layer_info = _write_blob(layout, tag_bytes)
    layer_desc = {"mediaType": OCI_LAYER_TAR_GZIP_MT, **layer_info}
    cfg_obj: dict[str, Any] = {"architecture": config_arch, "os": config_os, "rootfs": {"type": "layers", "diff_ids": [layer_info["digest"]]}}
    if config_variant is not None:
        cfg_obj["variant"] = config_variant
    cfg_info = _write_blob(layout, json.dumps(cfg_obj).encode("utf-8"))
    cfg_desc = {"mediaType": OCI_CONFIG_MT, **cfg_info}
    manifest_obj = {"schemaVersion": 2, "mediaType": OCI_MANIFEST_MT, "config": cfg_desc, "layers": [layer_desc]}
    manifest_info = _write_blob(layout, json.dumps(manifest_obj).encode("utf-8"))
    plat: dict[str, Any] = {"os": index_os, "architecture": index_arch}
    if index_variant is not None:
        plat["variant"] = index_variant
    return {"mediaType": OCI_MANIFEST_MT, "platform": plat, **manifest_info}


def _init_layout(tmp_path: Path, descriptors: list[dict[str, Any]]) -> Path:
    (tmp_path / "oci-layout").write_text(json.dumps({"imageLayoutVersion": "1.0.0"}), encoding="utf-8")
    (tmp_path / "index.json").write_text(
        json.dumps({"schemaVersion": 2, "mediaType": OCI_INDEX_MT, "manifests": descriptors}), encoding="utf-8"
    )
    return tmp_path


def test_valid_multiarch_layout_with_non_image_artifact(tmp_path: Path) -> None:
    amd64 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64", tag_bytes=b"amd64-layer")
    arm64 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="arm64", config_os="linux", config_arch="arm64", tag_bytes=b"arm64-layer")

    empty_cfg = {"mediaType": OCI_EMPTY_MT, **_write_blob(tmp_path, b"{}")}
    sbom_layer = {"mediaType": "application/spdx+json", **_write_blob(tmp_path, b'{"spdxVersion":"SPDX-2.3"}')}
    artifact_manifest = _write_blob(
        tmp_path,
        json.dumps({"schemaVersion": 2, "mediaType": OCI_MANIFEST_MT, "artifactType": "application/vnd.example.sbom+json", "config": empty_cfg, "layers": [sbom_layer]}).encode("utf-8"),
    )
    artifact_desc = {"mediaType": OCI_MANIFEST_MT, "artifactType": "application/vnd.example.sbom+json", "platform": {"os": "unknown", "architecture": "unknown"}, **artifact_manifest}

    report = audit_oci_layout(_init_layout(tmp_path, [amd64, arm64, artifact_desc]))
    assert report.status == "PASS"
    assert report.runnable_platforms == ["linux/amd64", "linux/arm64"]
    assert report.non_image_artifacts == [artifact_desc["digest"]]
    assert "does not prove publisher authenticity" in report.trust_boundary_note


def test_reject_arm64_descriptor_referencing_amd64_config(tmp_path: Path) -> None:
    mismatched = _add_image_to_layout(tmp_path, index_os="linux", index_arch="arm64", config_os="linux", config_arch="amd64")
    report = audit_oci_layout(_init_layout(tmp_path, [mismatched]))
    assert report.status == "FAIL"
    assert any(f.code == "PLATFORM_CONFIG_MISMATCH" for f in report.findings)


def test_reject_variant_mismatch_and_ambiguous_duplicates(tmp_path: Path) -> None:
    arm_v7 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="arm", index_variant="v7", config_os="linux", config_arch="arm", config_variant="v6")
    amd1 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64", tag_bytes=b"a")
    amd2 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64", tag_bytes=b"b")
    report = audit_oci_layout(_init_layout(tmp_path, [arm_v7, amd1, amd2]))
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"PLATFORM_CONFIG_MISMATCH", "AMBIGUOUS_PLATFORM"} <= codes


def test_detect_missing_blob_and_corrupted_digest(tmp_path: Path) -> None:
    desc = _add_image_to_layout(tmp_path, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64")
    manifest_hex = desc["digest"].split(":", 1)[1]
    manifest_path = tmp_path / "blobs" / "sha256" / manifest_hex
    manifest_obj = json.loads(manifest_path.read_text(encoding="utf-8"))
    # Corrupt layer bytes in place (same size, altered content)
    layer_hex = manifest_obj["layers"][0]["digest"].split(":", 1)[1]
    (tmp_path / "blobs" / "sha256" / layer_hex).write_bytes(b"XAYER")
    report = audit_oci_layout(_init_layout(tmp_path, [desc]))
    assert report.status == "FAIL"
    assert any(f.code == "DIGEST_MISMATCH" for f in report.findings)

    # Remove manifest blob entirely
    manifest_path.unlink()
    report_missing = audit_oci_layout(_init_layout(tmp_path, [desc]))
    assert report_missing.status == "FAIL"
    assert any(f.code == "MISSING_BLOB" for f in report_missing.findings)


def test_distinguish_invalid_input_and_unsupported_digest(tmp_path: Path) -> None:
    assert audit_oci_layout(tmp_path).status == "INVALID_INPUT"
    # oci-layout containing JSON array must return INVALID_INPUT, not AttributeError
    (tmp_path / "oci-layout").write_text("[]", encoding="utf-8")
    (tmp_path / "index.json").write_text(json.dumps({"schemaVersion": 2, "mediaType": OCI_INDEX_MT, "manifests": []}), encoding="utf-8")
    assert audit_oci_layout(tmp_path).status == "INVALID_INPUT"

    _init_layout(tmp_path, [{"mediaType": OCI_MANIFEST_MT, "digest": "sha512:" + "a" * 128, "size": 10}])
    assert audit_oci_layout(tmp_path).status == "UNSUPPORTED"

    _init_layout(tmp_path, [{"mediaType": OCI_INDEX_MT, "digest": "sha256:" + "b" * 64, "size": 10}])
    res_nested = audit_oci_layout(tmp_path)
    assert res_nested.status == "UNSUPPORTED"
    assert any(f.code == "UNSUPPORTED_NESTED_INDEX" for f in res_nested.findings)


def test_refuse_escaped_metadata_paths_and_bounded_read_limits(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    layout = tmp_path / "layout"
    outside = tmp_path / "outside"
    layout.mkdir()
    outside.mkdir()
    _init_layout(layout, [])
    outside_index = outside / "index.json"
    outside_index.write_text(json.dumps({"schemaVersion": 2, "mediaType": OCI_INDEX_MT, "manifests": []}), encoding="utf-8")

    # Non-regular file (directory) at oci-layout must be refused
    (layout / "oci-layout").unlink()
    (layout / "oci-layout").mkdir()
    res_dir = audit_oci_layout(layout)
    assert res_dir.status == "INVALID_INPUT"
    assert any(f.code == "UNSAFE_METADATA_PATH" for f in res_dir.findings)

    # Restore regular oci-layout and test symlink/realpath escape on index.json
    (layout / "oci-layout").rmdir()
    (layout / "oci-layout").write_text(json.dumps({"imageLayoutVersion": "1.0.0"}), encoding="utf-8")
    index_file = layout / "index.json"
    index_file.unlink()
    try:
        index_file.symlink_to(outside_index)
    except OSError:
        # Unprivileged Windows cannot create file symlinks; recreate regular index.json and simulate realpath escape
        index_file.write_text(json.dumps({"schemaVersion": 2, "mediaType": OCI_INDEX_MT, "manifests": []}), encoding="utf-8")
        orig_realpath = os.path.realpath
        monkeypatch.setattr(
            os.path,
            "realpath",
            lambda p, *a, **kw: str(outside_index) if Path(p).name == "index.json" else orig_realpath(p, *a, **kw),
        )
    res_escape = audit_oci_layout(layout)
    assert res_escape.status == "INVALID_INPUT"
    assert any(f.code == "UNSAFE_METADATA_PATH" for f in res_escape.findings)
    monkeypatch.undo()
    index_file.unlink()

    # Single bounded read enforces byte cap at read boundary even if stat().st_size lies
    _init_layout(layout, [])
    (layout / "oci-layout").write_bytes(b'{"imageLayoutVersion": "1.0.0"}')
    orig_stat = Path.stat

    class LyingStat:
        st_size = 1
        st_mode = orig_stat(layout / "oci-layout").st_mode

    monkeypatch.setattr(Path, "stat", lambda self, *a, **kw: LyingStat() if self.name == "oci-layout" else orig_stat(self, *a, **kw))
    with pytest.raises(BoundedReadLimitError):
        _read_contained_bounded_bytes(layout, ("oci-layout",), 8)
    monkeypatch.undo()

    # Oversized metadata (> MAX_META_BYTES) refused as METADATA_TOO_LARGE
    monkeypatch.setitem(globals(), "MAX_META_BYTES", 16)
    res_meta_cap = audit_oci_layout(layout)
    assert res_meta_cap.status == "INVALID_INPUT"
    assert any(f.code == "METADATA_TOO_LARGE" for f in res_meta_cap.findings)
    monkeypatch.undo()

    # Oversized blob (> MAX_BLOB_BYTES) refused at streaming read boundary as BLOB_TOO_LARGE
    desc = _add_image_to_layout(layout, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64", tag_bytes=b"0123456789abcdef")
    _init_layout(layout, [desc])
    monkeypatch.setitem(globals(), "MAX_BLOB_BYTES", 8)
    res_blob_cap = audit_oci_layout(layout)
    assert res_blob_cap.status == "UNSUPPORTED"
    assert any(f.code == "BLOB_TOO_LARGE" for f in res_blob_cap.findings)


def test_reject_artifact_with_missing_or_corrupted_referenced_blob(tmp_path: Path) -> None:
    amd64 = _add_image_to_layout(tmp_path, index_os="linux", index_arch="amd64", config_os="linux", config_arch="amd64")
    empty_cfg = {"mediaType": OCI_EMPTY_MT, **_write_blob(tmp_path, b"{}")}
    missing_layer = {"mediaType": "application/spdx+json", "digest": "sha256:" + "0" * 64, "size": 27}
    artifact_manifest = _write_blob(
        tmp_path,
        json.dumps(
            {
                "schemaVersion": 2,
                "mediaType": OCI_MANIFEST_MT,
                "artifactType": "application/vnd.example.sbom+json",
                "config": empty_cfg,
                "layers": [missing_layer],
            }
        ).encode("utf-8"),
    )
    artifact_desc = {
        "mediaType": OCI_MANIFEST_MT,
        "artifactType": "application/vnd.example.sbom+json",
        "platform": {"os": "unknown", "architecture": "unknown"},
        **artifact_manifest,
    }

    report = audit_oci_layout(_init_layout(tmp_path, [amd64, artifact_desc]))
    assert report.status == "FAIL"
    assert any(f.code == "MISSING_BLOB" for f in report.findings)
    assert artifact_desc["digest"] not in report.non_image_artifacts
    assert report.runnable_platforms == ["linux/amd64"]

    # Also fail if artifact config blob is missing
    sbom_layer = {"mediaType": "application/spdx+json", **_write_blob(tmp_path, b'{"spdxVersion":"SPDX-2.3"}')}
    missing_cfg = {"mediaType": OCI_EMPTY_MT, "digest": "sha256:" + "1" * 64, "size": 2}
    bad_cfg_manifest = _write_blob(
        tmp_path,
        json.dumps(
            {
                "schemaVersion": 2,
                "mediaType": OCI_MANIFEST_MT,
                "artifactType": "application/vnd.example.sbom+json",
                "config": missing_cfg,
                "layers": [sbom_layer],
            }
        ).encode("utf-8"),
    )
    bad_cfg_desc = {
        "mediaType": OCI_MANIFEST_MT,
        "artifactType": "application/vnd.example.sbom+json",
        "platform": {"os": "unknown", "architecture": "unknown"},
        **bad_cfg_manifest,
    }
    report_cfg = audit_oci_layout(_init_layout(tmp_path, [amd64, bad_cfg_desc]))
    assert report_cfg.status == "FAIL"
    assert any(f.code == "MISSING_BLOB" for f in report_cfg.findings)
    assert bad_cfg_desc["digest"] not in report_cfg.non_image_artifacts
```
