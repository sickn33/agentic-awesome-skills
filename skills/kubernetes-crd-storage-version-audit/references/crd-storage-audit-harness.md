# Local CRD Storage Version Audit Harness

This self-contained Python `pytest` module verifies Kubernetes `CustomResourceDefinition` (`apiextensions.k8s.io/v1`) storage version transitions read-only against saved `status.storedVersions`, `served`/`storage` semantics, `Webhook` conversion prerequisites, and malformed/unsupported inputs.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `PyYAML==6.0.3` and `pytest==9.1.1`:

```bash
pip install PyYAML==6.0.3 pytest==9.1.1
pytest -W error -v test_crd_storage_audit.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/kubernetes-crd-storage-version-audit/references/crd-storage-audit-harness.md"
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
cp out/block1.py test_crd_storage_audit.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

import pytest
import yaml


@dataclass(frozen=True)
class AuditFinding:
    code: str
    severity: str  # "ERROR" | "WARN"
    message: str


@dataclass
class CrdAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    crd_name: str | None = None
    current_storage_version: str | None = None
    proposed_storage_version: str | None = None
    current_stored_versions: list[str] = field(default_factory=list)
    removed_versions: list[str] = field(default_factory=list)
    findings: list[AuditFinding] = field(default_factory=list)
    migration_steps: list[str] = field(default_factory=list)
    caveats: list[str] = field(default_factory=list)


def _load_crd_doc(raw_yaml: str, label: str) -> tuple[dict[str, Any] | None, CrdAuditReport | None]:
    if not isinstance(raw_yaml, str) or not raw_yaml.strip():
        return None, CrdAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("EMPTY_INPUT", "ERROR", f"{label} YAML input is empty")],
        )
    try:
        docs = list(yaml.safe_load_all(raw_yaml))
    except yaml.YAMLError as exc:
        return None, CrdAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("YAML_PARSE_ERROR", "ERROR", f"{label} YAML parse error: {exc}")],
        )
    if len(docs) != 1 or not isinstance(docs[0], dict):
        return None, CrdAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("INVALID_DOCUMENT", "ERROR", f"{label} must contain exactly one YAML mapping")],
        )
    doc = docs[0]
    if doc.get("kind") != "CustomResourceDefinition":
        return None, CrdAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("NOT_A_CRD", "ERROR", f"{label} kind must be CustomResourceDefinition, got {doc.get('kind')!r}")],
        )
    api_version = doc.get("apiVersion")
    if api_version == "apiextensions.k8s.io/v1beta1":
        return None, CrdAuditReport(
            status="UNSUPPORTED",
            findings=[AuditFinding("UNSUPPORTED_CRD_API", "ERROR", f"{label} uses deprecated apiextensions.k8s.io/v1beta1; only v1 CRDs are audited")],
        )
    if api_version != "apiextensions.k8s.io/v1":
        return None, CrdAuditReport(
            status="INVALID_INPUT",
            findings=[AuditFinding("INVALID_CRD_API", "ERROR", f"{label} has unexpected apiVersion {api_version!r}")],
        )
    return doc, None


def _extract_versions(doc: dict[str, Any], label: str) -> tuple[dict[str, dict[str, Any]] | None, list[AuditFinding]]:
    findings: list[AuditFinding] = []
    spec = doc.get("spec")
    if not isinstance(spec, dict) or not isinstance(spec.get("versions"), list) or not spec["versions"]:
        findings.append(AuditFinding("MISSING_SPEC_VERSIONS", "ERROR", f"{label} spec.versions must be a non-empty list"))
        return None, findings
    versions: dict[str, dict[str, Any]] = {}
    for idx, entry in enumerate(spec["versions"]):
        if not isinstance(entry, dict) or not isinstance(entry.get("name"), str) or not entry["name"].strip():
            findings.append(AuditFinding("INVALID_VERSION_ENTRY", "ERROR", f"{label} spec.versions[{idx}] missing string name"))
            return None, findings
        name = entry["name"]
        if name in versions:
            findings.append(AuditFinding("DUPLICATE_VERSION_NAME", "ERROR", f"{label} defines duplicate version {name!r}"))
            return None, findings
        served = entry.get("served")
        storage = entry.get("storage")
        if not isinstance(served, bool) or not isinstance(storage, bool):
            findings.append(
                AuditFinding("INVALID_VERSION_FLAGS", "ERROR", f"{label} version {name!r} must have boolean served and storage fields")
            )
            return None, findings
        versions[name] = entry
    return versions, findings


def _is_valid_webhook_url(url: Any) -> bool:
    if not isinstance(url, str) or not url:
        return False
    if any(ch.isspace() or ord(ch) < 32 or ord(ch) == 127 for ch in url):
        return False
    try:
        parsed = urlsplit(url)
        port = parsed.port
    except ValueError:
        return False
    if parsed.scheme != "https" or not parsed.netloc or not parsed.hostname:
        return False
    if parsed.username is not None or parsed.password is not None or "?" in url or "#" in url:
        return False
    if port is not None and not (1 <= port <= 65535):
        return False
    return True


def _is_valid_webhook_service(svc: Any) -> bool:
    if not isinstance(svc, dict):
        return False
    svc_name = svc.get("name")
    svc_ns = svc.get("namespace")
    if not isinstance(svc_name, str) or not svc_name.strip():
        return False
    if not isinstance(svc_ns, str) or not svc_ns.strip():
        return False
    if "port" in svc and svc["port"] is not None:
        port = svc["port"]
        if not isinstance(port, int) or isinstance(port, bool) or not (1 <= port <= 65535):
            return False
    if "path" in svc and svc["path"] is not None:
        path = svc["path"]
        if (
            not isinstance(path, str)
            or not path.startswith("/")
            or any(ch.isspace() or ord(ch) < 32 or ord(ch) == 127 for ch in path)
        ):
            return False
    return True


def _has_valid_client_config(client_cfg: Any) -> bool:
    if not isinstance(client_cfg, dict):
        return False
    has_url = client_cfg.get("url") is not None
    has_service = client_cfg.get("service") is not None
    if has_url == has_service:
        return False
    if "caBundle" in client_cfg and client_cfg["caBundle"] is not None:
        if not isinstance(client_cfg["caBundle"], (str, bytes)):
            return False
    if has_url:
        return _is_valid_webhook_url(client_cfg["url"])
    return _is_valid_webhook_service(client_cfg["service"])


def _audit_conversion(spec: dict[str, Any], version_count: int, storage_changed: bool) -> list[AuditFinding]:
    findings: list[AuditFinding] = []
    conversion = spec.get("conversion")

    if conversion is None:
        strategy = "None"
    elif not isinstance(conversion, dict):
        return [AuditFinding("INVALID_CONVERSION", "ERROR", "spec.conversion must be a mapping when present")]
    else:
        strategy = conversion.get("strategy", "None")

    if strategy == "None":
        if version_count > 1:
            msg = "Multi-version CRD uses conversion.strategy=None (identity conversion only)"
            findings.append(AuditFinding("IDENTITY_CONVERSION_ONLY" if not storage_changed else "CONVERSION_STRATEGY_NONE_ON_MIGRATION", "WARN", msg))
        return findings

    if strategy != "Webhook":
        return [AuditFinding("UNKNOWN_CONVERSION_STRATEGY", "ERROR", f"Unsupported conversion.strategy {strategy!r}")]

    if version_count <= 1:
        findings.append(
            AuditFinding("UNNECESSARY_WEBHOOK", "WARN", "Single-version proposed CRD still declares conversion.strategy=Webhook")
        )

    webhook = conversion.get("webhook")
    if not isinstance(webhook, dict):
        findings.append(
            AuditFinding("INCOMPLETE_CONVERSION_WEBHOOK", "ERROR", "conversion.strategy=Webhook requires conversion.webhook object")
        )
        return findings

    review_versions = webhook.get("conversionReviewVersions")
    if (
        not isinstance(review_versions, list)
        or not review_versions
        or not all(isinstance(rv, str) and bool(rv.strip()) for rv in review_versions)
    ):
        findings.append(
            AuditFinding(
                "MISSING_CONVERSION_REVIEW_VERSIONS",
                "ERROR",
                "conversion.webhook.conversionReviewVersions must be a non-empty list of non-empty version strings",
            )
        )
    elif "v1" not in review_versions:
        findings.append(
            AuditFinding(
                "MISSING_CONVERSION_REVIEW_V1",
                "ERROR",
                "Strict v1 ConversionReview policy requires 'v1' in conversion.webhook.conversionReviewVersions (API server also accepts legacy 'v1beta1')",
            )
        )

    if not _has_valid_client_config(webhook.get("clientConfig")):
        findings.append(
            AuditFinding(
                "MISSING_WEBHOOK_CLIENT_CONFIG",
                "ERROR",
                "conversion.webhook.clientConfig must define exactly one of a valid HTTPS 'url' or 'service' (with non-empty 'name' and 'namespace', optional port 1..65535, and optional path starting with '/')",
            )
        )
    return findings


def _extract_identity(doc: dict[str, Any], label: str) -> tuple[tuple[str, str, str, str] | None, AuditFinding | None]:
    meta = doc.get("metadata")
    spec = doc.get("spec")
    if not isinstance(meta, dict):
        return None, AuditFinding("INVALID_METADATA", "ERROR", f"{label} metadata must be a YAML mapping")
    if not isinstance(spec, dict):
        return None, AuditFinding("INVALID_SPEC", "ERROR", f"{label} spec must be a YAML mapping")
    names = spec.get("names")
    if not isinstance(names, dict):
        return None, AuditFinding("INVALID_SPEC_NAMES", "ERROR", f"{label} spec.names must be a YAML mapping")
    crd_name = meta.get("name")
    group = spec.get("group")
    plural = names.get("plural")
    scope = spec.get("scope")
    fields = (crd_name, group, plural, scope)
    if not all(isinstance(v, str) and v.strip() for v in fields):
        return None, AuditFinding(
            "INVALID_CRD_IDENTITY",
            "ERROR",
            f"{label} must define non-empty string metadata.name, spec.group, spec.names.plural, and spec.scope",
        )
    return (crd_name, group, plural, scope), None


def audit_crd_storage_transition(current_yaml: str, proposed_yaml: str) -> CrdAuditReport:
    curr_doc, err = _load_crd_doc(current_yaml, "current CRD")
    if err is not None:
        return err
    prop_doc, err = _load_crd_doc(proposed_yaml, "proposed CRD")
    if err is not None:
        return err
    assert curr_doc is not None and prop_doc is not None

    curr_id, id_err = _extract_identity(curr_doc, "current CRD")
    if id_err is not None or curr_id is None:
        return CrdAuditReport(status="INVALID_INPUT", findings=[id_err] if id_err else [])
    prop_id, id_err = _extract_identity(prop_doc, "proposed CRD")
    if id_err is not None or prop_id is None:
        return CrdAuditReport(status="INVALID_INPUT", crd_name=curr_id[0], findings=[id_err] if id_err else [])
    curr_name = curr_id[0]
    if curr_id != prop_id:
        return CrdAuditReport(
            status="INVALID_INPUT",
            crd_name=curr_name,
            findings=[AuditFinding("CRD_IDENTITY_MISMATCH", "ERROR", f"CRD identity mismatch: current={curr_id!r} vs proposed={prop_id!r}")],
        )

    curr_versions, curr_err = _extract_versions(curr_doc, "current CRD")
    if curr_versions is None:
        return CrdAuditReport(status="INVALID_INPUT", crd_name=curr_name, findings=curr_err)
    prop_versions, prop_err = _extract_versions(prop_doc, "proposed CRD")
    if prop_versions is None:
        return CrdAuditReport(status="INVALID_INPUT", crd_name=curr_name, findings=prop_err)

    findings: list[AuditFinding] = []
    caveats = [
        "Saved status.storedVersions is a static snapshot; it does not prove every live etcd object has been rewritten or that StorageVersion reconciliation is complete.",
        "This harness enforces a strict v1 ConversionReview policy requiring 'v1' in conversionReviewVersions, stricter than Kubernetes API-server acceptance of legacy 'v1beta1'.",
    ]

    curr_storage = [name for name, v in curr_versions.items() if v["storage"]]
    prop_storage = [name for name, v in prop_versions.items() if v["storage"]]
    if len(curr_storage) != 1:
        findings.append(
            AuditFinding("INVALID_CURRENT_STORAGE_COUNT", "ERROR", f"Current CRD must have exactly 1 storage:true version, found {curr_storage}")
        )
    if len(prop_storage) != 1:
        findings.append(
            AuditFinding("INVALID_STORAGE_VERSION_COUNT", "ERROR", f"Proposed CRD must have exactly 1 storage:true version, found {prop_storage}")
        )

    status_obj = curr_doc.get("status")
    stored_versions_raw = status_obj.get("storedVersions") if isinstance(status_obj, dict) else None
    if not isinstance(stored_versions_raw, list) or not stored_versions_raw or not all(isinstance(v, str) and v for v in stored_versions_raw):
        findings.append(
            AuditFinding(
                "MISSING_STATUS_EVIDENCE",
                "ERROR",
                "Current CRD status.storedVersions is missing or empty; never assume zero stored versions exist without live verification",
            )
        )
        stored_versions: list[str] = []
    else:
        stored_versions = list(stored_versions_raw)

    prop_storage_ver = prop_storage[0] if len(prop_storage) == 1 else None
    curr_storage_ver = curr_storage[0] if len(curr_storage) == 1 else None

    if curr_storage_ver and stored_versions and curr_storage_ver not in stored_versions:
        findings.append(
            AuditFinding(
                "INCONSISTENT_CURRENT_STORAGE_EVIDENCE",
                "ERROR",
                f"Current storage:true version {curr_storage_ver!r} is absent from current status.storedVersions={stored_versions}",
            )
        )

    removed_versions = sorted(set(curr_versions) - set(prop_versions))
    still_stored_removed = [v for v in removed_versions if v in stored_versions]
    if still_stored_removed:
        findings.append(
            AuditFinding(
                "REMOVED_STORED_VERSION",
                "ERROR",
                f"Cannot remove version(s) {still_stored_removed} from spec.versions while still listed in current status.storedVersions={stored_versions}",
            )
        )

    unlisted_current_stored = [v for v in stored_versions if v not in curr_versions]
    if unlisted_current_stored:
        findings.append(
            AuditFinding(
                "STORED_VERSION_NOT_IN_CURRENT_SPEC",
                "ERROR",
                f"Current status.storedVersions lists version(s) {unlisted_current_stored} absent from current spec.versions",
            )
        )

    orphaned_proposed_stored = [v for v in stored_versions if v not in prop_versions and v not in still_stored_removed]
    if orphaned_proposed_stored:
        findings.append(
            AuditFinding(
                "ORPHANED_STORED_VERSION",
                "ERROR",
                f"Proposed spec.versions omits version(s) {orphaned_proposed_stored} still present in current status.storedVersions={stored_versions}",
            )
        )

    if prop_storage_ver and not prop_versions[prop_storage_ver]["served"]:
        findings.append(
            AuditFinding("UNSERVED_STORAGE_VERSION", "WARN", f"Proposed storage version {prop_storage_ver!r} has served=false; API writes to it will fail")
        )

    storage_changed = curr_storage_ver is not None and prop_storage_ver is not None and curr_storage_ver != prop_storage_ver
    findings.extend(_audit_conversion(prop_doc["spec"], len(prop_versions), storage_changed))

    migration_steps: list[str] = []
    if still_stored_removed or orphaned_proposed_stored or (prop_storage_ver and any(sv != prop_storage_ver for sv in stored_versions)):
        migration_steps = [
            f"1. Keep versions {sorted(set(stored_versions) | set(prop_versions))} in spec.versions (mark deprecated versions served: false, storage: false) until migration completes.",
            f"2. Ensure proposed storage version {prop_storage_ver or '<target>'} has storage: true and valid conversion if schemas differ.",
            f"3. Read and re-write all existing custom objects in the cluster so etcd persists them at {prop_storage_ver or '<target>'}.",
            "4. Confirm cluster object migration and wait/update status.storedVersions so deprecated versions are absent before removing them from spec.versions.",
        ]

    has_error = any(f.severity == "ERROR" for f in findings)
    return CrdAuditReport(
        status="FAIL" if has_error else "PASS",
        crd_name=curr_name,
        current_storage_version=curr_storage_ver,
        proposed_storage_version=prop_storage_ver,
        current_stored_versions=stored_versions,
        removed_versions=removed_versions,
        findings=findings,
        migration_steps=migration_steps,
        caveats=caveats,
    )


def _make_crd(
    *,
    versions: list[dict[str, Any]],
    stored_versions: list[str] | None,
    conversion: dict[str, Any] | None = None,
    api_version: str = "apiextensions.k8s.io/v1",
    name: str = "widgets.example.io",
) -> str:
    doc: dict[str, Any] = {
        "apiVersion": api_version,
        "kind": "CustomResourceDefinition",
        "metadata": {"name": name},
        "spec": {
            "group": "example.io",
            "names": {"kind": "Widget", "plural": "widgets"},
            "scope": "Namespaced",
            "versions": versions,
        },
    }
    if conversion is not None:
        doc["spec"]["conversion"] = conversion
    if stored_versions is not None:
        doc["status"] = {"storedVersions": stored_versions}
    return yaml.safe_dump(doc, sort_keys=False)


def test_safe_removal_after_migration_evidence() -> None:
    current = _make_crd(
        versions=[
            {"name": "v1beta1", "served": False, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=["v1"],
    )
    proposed = _make_crd(
        versions=[{"name": "v1", "served": True, "storage": True}],
        stored_versions=None,
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "PASS"
    assert report.removed_versions == ["v1beta1"]
    assert report.proposed_storage_version == "v1"
    assert any("does not prove every live etcd object has been rewritten" in c for c in report.caveats)


def test_reject_removing_version_still_in_stored_versions() -> None:
    current = _make_crd(
        versions=[
            {"name": "v1beta1", "served": True, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=["v1beta1", "v1"],
    )
    proposed = _make_crd(
        versions=[{"name": "v1", "served": True, "storage": True}],
        stored_versions=None,
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert "REMOVED_STORED_VERSION" in codes
    assert len(report.migration_steps) == 4


def test_allow_intermediate_unserved_stage_when_version_retained() -> None:
    current = _make_crd(
        versions=[
            {"name": "v1beta1", "served": True, "storage": True},
        ],
        stored_versions=["v1beta1"],
    )
    proposed = _make_crd(
        versions=[
            {"name": "v1beta1", "served": False, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=None,
        conversion={
            "strategy": "Webhook",
            "webhook": {
                "conversionReviewVersions": ["v1"],
                "clientConfig": {"service": {"namespace": "system", "name": "widget-webhook", "path": "/convert"}},
            },
        },
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "PASS"
    assert report.removed_versions == []
    assert any("served: false, storage: false" in step for step in report.migration_steps)


@pytest.mark.parametrize(
    "proposed_versions",
    [
        [{"name": "v1beta1", "served": True, "storage": False}, {"name": "v1", "served": True, "storage": False}],
        [{"name": "v1beta1", "served": True, "storage": True}, {"name": "v1", "served": True, "storage": True}],
    ],
)
def test_reject_zero_or_multiple_proposed_storage_versions(proposed_versions: list[dict[str, Any]]) -> None:
    current = _make_crd(versions=[{"name": "v1beta1", "served": True, "storage": True}], stored_versions=["v1beta1"])
    proposed = _make_crd(versions=proposed_versions, stored_versions=None)
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    assert any(f.code == "INVALID_STORAGE_VERSION_COUNT" for f in report.findings)


def test_missing_status_stored_versions_is_error_not_assumed_safe() -> None:
    current = _make_crd(
        versions=[
            {"name": "v1beta1", "served": True, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=None,
    )
    proposed = _make_crd(versions=[{"name": "v1", "served": True, "storage": True}], stored_versions=None)
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    assert any(f.code == "MISSING_STATUS_EVIDENCE" for f in report.findings)


def test_incomplete_webhook_conversion_detected() -> None:
    current = _make_crd(versions=[{"name": "v1beta1", "served": True, "storage": True}], stored_versions=["v1beta1"])
    proposed = _make_crd(
        versions=[
            {"name": "v1beta1", "served": False, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=None,
        conversion={"strategy": "Webhook", "webhook": {"conversionReviewVersions": ["v1beta1"]}},
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"MISSING_CONVERSION_REVIEW_V1", "MISSING_WEBHOOK_CLIENT_CONFIG"} <= codes


def test_distinguish_invalid_and_unsupported_inputs() -> None:
    valid_v1 = _make_crd(versions=[{"name": "v1", "served": True, "storage": True}], stored_versions=["v1"])
    legacy_v1beta1 = _make_crd(
        versions=[{"name": "v1", "served": True, "storage": True}],
        stored_versions=["v1"],
        api_version="apiextensions.k8s.io/v1beta1",
    )
    assert audit_crd_storage_transition(legacy_v1beta1, valid_v1).status == "UNSUPPORTED"
    assert audit_crd_storage_transition("kind: Deployment\napiVersion: apps/v1\n", valid_v1).status == "INVALID_INPUT"
    assert audit_crd_storage_transition("not: [valid: yaml", valid_v1).status == "INVALID_INPUT"

    bad_metadata = (
        "apiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\n"
        "metadata: [x]\nspec:\n  group: example.io\n  names:\n    kind: Widget\n    plural: widgets\n"
        "  scope: Namespaced\n  versions:\n    - name: v1\n      served: true\n      storage: true\n"
    )
    res_bad_meta = audit_crd_storage_transition(bad_metadata, valid_v1)
    assert res_bad_meta.status == "INVALID_INPUT"
    assert any(f.code == "INVALID_METADATA" for f in res_bad_meta.findings)


def test_reject_orphaned_stored_version_inconsistent_current_storage_and_single_version_bad_webhook() -> None:
    # Stored version v1alpha1 absent from both current and proposed spec.versions
    curr_orphaned = _make_crd(versions=[{"name": "v1", "served": True, "storage": True}], stored_versions=["v1alpha1", "v1"])
    prop_v1 = _make_crd(versions=[{"name": "v1", "served": True, "storage": True}], stored_versions=None)
    res_orphan = audit_crd_storage_transition(curr_orphaned, prop_v1)
    assert res_orphan.status == "FAIL"
    assert {"STORED_VERSION_NOT_IN_CURRENT_SPEC", "ORPHANED_STORED_VERSION"} <= {f.code for f in res_orphan.findings}

    # Current storage:true version absent from status.storedVersions
    curr_inconsistent = _make_crd(
        versions=[{"name": "v1beta1", "served": True, "storage": False}, {"name": "v1", "served": True, "storage": True}],
        stored_versions=["v1beta1"],
    )
    res_inconsistent = audit_crd_storage_transition(curr_inconsistent, prop_v1)
    assert res_inconsistent.status == "FAIL"
    assert "INCONSISTENT_CURRENT_STORAGE_EVIDENCE" in {f.code for f in res_inconsistent.findings}

    # Single-version CRD with strategy=Webhook but missing webhook / empty clientConfig must still fail
    prop_bad_single_webhook = _make_crd(
        versions=[{"name": "v1", "served": True, "storage": True}],
        stored_versions=None,
        conversion={"strategy": "Webhook", "webhook": {"conversionReviewVersions": ["v1"], "clientConfig": {"service": {}}}},
    )
    curr_v1 = _make_crd(versions=[{"name": "v1", "served": True, "storage": True}], stored_versions=["v1"])
    res_single_wh = audit_crd_storage_transition(curr_v1, prop_bad_single_webhook)
    assert res_single_wh.status == "FAIL"
    assert {"UNNECESSARY_WEBHOOK", "MISSING_WEBHOOK_CLIENT_CONFIG"} <= {f.code for f in res_single_wh.findings}


def test_accept_valid_https_webhook_url_and_service_fields() -> None:
    current = _make_crd(versions=[{"name": "v1beta1", "served": True, "storage": True}], stored_versions=["v1beta1"])
    for client_config in [
        {"url": "https://webhook.example.com:8443/convert", "caBundle": "LS0tLS1CRUdJTi0tLS0t"},
        {"service": {"namespace": "system", "name": "widget-webhook", "port": 8443, "path": "/convert"}},
    ]:
        proposed = _make_crd(
            versions=[
                {"name": "v1beta1", "served": False, "storage": False},
                {"name": "v1", "served": True, "storage": True},
            ],
            stored_versions=None,
            conversion={
                "strategy": "Webhook",
                "webhook": {"conversionReviewVersions": ["v1"], "clientConfig": client_config},
            },
        )
        report = audit_crd_storage_transition(current, proposed)
        assert report.status == "PASS"


@pytest.mark.parametrize(
    "bad_client_config",
    [
        {"url": "http://webhook.example.com/convert"},
        {"url": "not-a-url"},
        {"url": "https://"},
        {"url": "https:///convert"},
        {"url": "https://:443/convert"},
        {"url": "https://webhook.example.com/convert with space"},
        {"url": "https://webhook.example.com:99999/convert"},
        {"url": "https://fixture@webhook.example.com/convert"},
        {"url": "https://webhook.example.com/convert?mode=test"},
        {"url": "https://webhook.example.com/convert#step"},
        {"url": "https://webhook.example.com/convert", "service": {"namespace": "system", "name": "widget-webhook"}},
        {},
        {"service": {"namespace": "system", "name": "widget-webhook", "port": 0}},
        {"service": {"namespace": "system", "name": "widget-webhook", "port": True}},
        {"service": {"namespace": "system", "name": "widget-webhook", "port": "443"}},
        {"service": {"namespace": "system", "name": "widget-webhook", "path": "convert"}},
        {"service": {"namespace": "system", "name": "widget-webhook", "path": 123}},
    ],
)
def test_reject_invalid_webhook_client_configs(bad_client_config: dict[str, Any]) -> None:
    current = _make_crd(versions=[{"name": "v1beta1", "served": True, "storage": True}], stored_versions=["v1beta1"])
    proposed = _make_crd(
        versions=[
            {"name": "v1beta1", "served": False, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=None,
        conversion={
            "strategy": "Webhook",
            "webhook": {"conversionReviewVersions": ["v1"], "clientConfig": bad_client_config},
        },
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    assert "MISSING_WEBHOOK_CLIENT_CONFIG" in {f.code for f in report.findings}


@pytest.mark.parametrize("bad_review_versions", [[], ["v1", ""], ["v1", "  "], ["v1", 123]])
def test_reject_invalid_conversion_review_version_elements(bad_review_versions: list[Any]) -> None:
    current = _make_crd(versions=[{"name": "v1beta1", "served": True, "storage": True}], stored_versions=["v1beta1"])
    proposed = _make_crd(
        versions=[
            {"name": "v1beta1", "served": False, "storage": False},
            {"name": "v1", "served": True, "storage": True},
        ],
        stored_versions=None,
        conversion={
            "strategy": "Webhook",
            "webhook": {
                "conversionReviewVersions": bad_review_versions,
                "clientConfig": {"service": {"namespace": "system", "name": "widget-webhook"}},
            },
        },
    )
    report = audit_crd_storage_transition(current, proposed)
    assert report.status == "FAIL"
    assert "MISSING_CONVERSION_REVIEW_VERSIONS" in {f.code for f in report.findings}
```
