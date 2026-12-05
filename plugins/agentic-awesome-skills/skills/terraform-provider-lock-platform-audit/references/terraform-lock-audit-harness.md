# Local Terraform Provider Lock Platform Audit Harness

This self-contained Python `pytest` module creates synthetic Terraform filesystem provider mirrors (`-fs-mirror`) and drives the real pinned **`Terraform v1.17.2`** `terraform providers lock` CLI inside isolated temporary workspaces to verify provider addresses/versions, CI platform matrices, missing mirror packages, altered package `h1:` checksum mismatches, lockfile platform-opacity limits, and unauthenticated-mirror trust boundaries.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `lark==1.3.1`, `pytest==9.1.1`, and **`Terraform==v1.17.2`**:

```bash
pip install lark==1.3.1 pytest==9.1.1
terraform version             # verify Terraform v1.17.2 is on PATH (or set TERRAFORM_BIN)
pytest -W error -v test_terraform_lock_audit.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/terraform-provider-lock-platform-audit/references/terraform-lock-audit-harness.md"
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
cp out/block1.py test_terraform_lock_audit.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from typing import Any
from zipfile import ZipFile, ZipInfo

from lark import Lark, Transformer, exceptions as lark_exc
import pytest


def resolve_terraform_bin() -> str:
    candidate = os.environ.get("TERRAFORM_BIN") or shutil.which("terraform")
    if not candidate:
        pytest.fail("terraform binary not found on PATH and TERRAFORM_BIN is unset")
    return candidate


def _isolated_tf_env(work: Path, mirror_dir: Path) -> dict[str, str]:
    tfrc = work / "local.tfrc"
    tfrc.write_text(
        "disable_checkpoint = true\n"
        "provider_installation {\n"
        "  filesystem_mirror {\n"
        f"    path = {json.dumps(str(mirror_dir))}\n"
        "  }\n"
        "}\n",
        encoding="utf-8",
    )
    env = {k: v for k, v in os.environ.items() if not k.startswith("TF_")}
    env.update(
        {
            "CHECKPOINT_DISABLE": "1",
            "TF_IN_AUTOMATION": "1",
            "TF_INPUT": "0",
            "TF_CLI_CONFIG_FILE": str(tfrc),
            "TF_DATA_DIR": str(work / "tf-data"),
        }
    )
    return env


LOCKFILE_HCL_GRAMMAR = r"""
start: block*
block: "provider" STRING "{" attr* "}"
attr: IDENT "=" value
?value: STRING        -> str_val
      | list_val
list_val: "[" (STRING (","? STRING)* ","?)? "]"

STRING: /"([^"\\\n\r]|\\.)*"/
IDENT: /[A-Za-z_][A-Za-z0-9_-]*/
COMMENT: /#[^\n\r]*|\/\/[^\n\r]*|\/\*[\s\S]*?\*\//

%ignore /[ \t\r\n]+/
%ignore COMMENT
"""

LOCKFILE_PARSER = Lark(LOCKFILE_HCL_GRAMMAR, parser="lalr")
PROVIDER_ADDR_RE = re.compile(r"^[a-z0-9.-]+/[a-z0-9_-]+/[a-z0-9_-]+$")
PLATFORM_RE = re.compile(r"^[a-z0-9]+_[a-z0-9]+$")


class _LockfileTransformer(Transformer):
    def start(self, items: list[tuple[str, dict[str, object]]]) -> dict[str, dict[str, object]]:
        providers: dict[str, dict[str, object]] = {}
        for addr, body in items:
            if addr in providers:
                raise ValueError(f"Duplicate provider block {addr!r}")
            providers[addr] = body
        return providers

    def block(self, items: list[Any]) -> tuple[str, dict[str, object]]:
        addr = json.loads(items[0])
        attrs = {k: v for k, v in items[1:]}
        if "version" not in attrs or not isinstance(attrs["version"], str):
            raise ValueError(f"Provider {addr!r} missing string version")
        hashes = attrs.get("hashes")
        if hashes is None or not isinstance(hashes, list):
            raise ValueError(f"Provider {addr!r} missing hashes list")
        return addr, {"version": attrs["version"], "hashes": set(hashes)}

    def attr(self, items: list[Any]) -> tuple[str, object]:
        return str(items[0]), items[1]

    def str_val(self, items: list[Any]) -> str:
        return str(json.loads(items[0]))

    def list_val(self, items: list[Any]) -> list[str]:
        return [str(json.loads(tok)) for tok in items]


@dataclass(frozen=True)
class LockAuditFinding:
    code: str
    severity: str
    message: str


@dataclass
class TerraformLockAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT"
    platforms_checked: list[str] = field(default_factory=list)
    candidate_hashes: dict[str, set[str]] = field(default_factory=dict)
    mirror_hashes: dict[str, set[str]] = field(default_factory=dict)
    unauthenticated_mirror_warning: bool = True
    platform_identity_caveat: str = (
        ".terraform.lock.hcl hashes are unlabeled h1:/zh: digests; lockfile contents alone do not map individual h1: digests to OS/arch platforms."
    )
    trust_boundary_note: str = (
        "Local -fs-mirror retrieval verifies archive integrity against the mirror (unauthenticated); it does not prove upstream GPG signature or origin provenance."
    )
    findings: list[LockAuditFinding] = field(default_factory=list)


def parse_lockfile(lock_text: str) -> dict[str, dict[str, object]] | None:
    """Parse .terraform.lock.hcl using a strict Lark HCL grammar (strips comments, rejects trailing syntax)."""
    if not isinstance(lock_text, str) or not lock_text.strip():
        return None
    try:
        tree = LOCKFILE_PARSER.parse(lock_text)
        providers = _LockfileTransformer().transform(tree)
    except (lark_exc.LarkError, lark_exc.VisitError, ValueError, json.JSONDecodeError):
        return None
    return providers if providers else None


def _validate_trusted_versions_tf(versions_tf: str) -> str | None:
    if not isinstance(versions_tf, str) or not versions_tf.strip():
        return "versions.tf must be a non-empty HCL configuration string"
    if re.search(r"(?m)^\s*module\s+\"", versions_tf):
        return "Remote or local module declarations are unsupported; supply trusted synthetic required_providers only"
    return None


def audit_lockfile_against_mirror(
    *,
    versions_tf: str,
    candidate_lock_hcl: str,
    required_providers: dict[str, str],  # canonical source -> exact version
    platforms: list[str],
    mirror_dir: Path,
) -> TerraformLockAuditReport:
    tf_scope_err = _validate_trusted_versions_tf(versions_tf)
    if tf_scope_err is not None:
        return TerraformLockAuditReport(
            status="INVALID_INPUT",
            platforms_checked=list(platforms),
            findings=[LockAuditFinding("UNSUPPORTED_OR_INVALID_TF_CONFIG", "ERROR", tf_scope_err)],
        )
    if not isinstance(platforms, list) or not platforms or not all(isinstance(p, str) and PLATFORM_RE.fullmatch(p) for p in platforms):
        return TerraformLockAuditReport(
            status="INVALID_INPUT",
            platforms_checked=list(platforms) if isinstance(platforms, list) else [],
            findings=[LockAuditFinding("INVALID_PLATFORM_MATRIX", "ERROR", "platforms must be a non-empty list of <os>_<arch> identifiers")],
        )
    if not isinstance(required_providers, dict) or not required_providers or not all(
        isinstance(addr, str) and PROVIDER_ADDR_RE.fullmatch(addr) and isinstance(ver, str) and bool(ver.strip())
        for addr, ver in required_providers.items()
    ):
        return TerraformLockAuditReport(
            status="INVALID_INPUT",
            platforms_checked=list(platforms),
            findings=[LockAuditFinding("INVALID_REQUIRED_PROVIDERS", "ERROR", "required_providers must map valid registry addresses to non-empty versions")],
        )

    parsed_candidate = parse_lockfile(candidate_lock_hcl)
    if parsed_candidate is None:
        return TerraformLockAuditReport(
            status="INVALID_INPUT",
            platforms_checked=platforms,
            findings=[LockAuditFinding("INVALID_LOCKFILE", "ERROR", "Unable to parse provider blocks in .terraform.lock.hcl")],
        )

    findings: list[LockAuditFinding] = []
    candidate_hashes: dict[str, set[str]] = {}
    for addr, req_ver in required_providers.items():
        if addr not in parsed_candidate:
            findings.append(LockAuditFinding("MISSING_LOCK_PROVIDER", "ERROR", f"Provider {addr!r} absent from .terraform.lock.hcl"))
            continue
        locked_ver = str(parsed_candidate[addr]["version"])
        if locked_ver != req_ver:
            findings.append(
                LockAuditFinding("VERSION_MISMATCH", "ERROR", f"Provider {addr!r} locked at {locked_ver!r}, expected {req_ver!r}")
            )
        hashes = set(parsed_candidate[addr]["hashes"])  # type: ignore[arg-type]
        if not hashes:
            findings.append(LockAuditFinding("EMPTY_LOCK_HASHES", "ERROR", f"Provider {addr!r} has empty hashes list"))
        candidate_hashes[addr] = hashes

    if findings:
        return TerraformLockAuditReport(status="FAIL", platforms_checked=platforms, candidate_hashes=candidate_hashes, findings=findings)

    tf_bin = resolve_terraform_bin()
    mirror_hashes: dict[str, set[str]] = {}
    unauthenticated = False

    # 1) Validate candidate lockfile natively with Terraform HCL processing before comparing fresh lockfile
    with tempfile.TemporaryDirectory(prefix="tf-lock-validate-") as val_tmp:
        val_dir = Path(val_tmp)
        (val_dir / "versions.tf").write_text(versions_tf, encoding="utf-8")
        (val_dir / ".terraform.lock.hcl").write_text(candidate_lock_hcl, encoding="utf-8")
        val_cmd = [tf_bin, "providers", "lock", "-no-color", f"-fs-mirror={mirror_dir}", *[f"-platform={p}" for p in platforms]]
        val_proc = subprocess.run(
            val_cmd, cwd=val_dir, env=_isolated_tf_env(val_dir, mirror_dir), capture_output=True, text=True, encoding="utf-8", timeout=30, check=False
        )
        if val_proc.returncode != 0:
            msg = ((val_proc.stdout or "") + "\n" + (val_proc.stderr or "")).strip()
            if "Error:" in msg and ".terraform.lock.hcl" in msg:
                return TerraformLockAuditReport(
                    status="INVALID_INPUT",
                    platforms_checked=platforms,
                    candidate_hashes=candidate_hashes,
                    findings=[LockAuditFinding("NATIVE_HCL_SYNTAX_ERROR", "ERROR", msg)],
                )

    with tempfile.TemporaryDirectory(prefix="tf-lock-audit-") as tmp:
        work = Path(tmp)
        (work / "versions.tf").write_text(versions_tf, encoding="utf-8")
        # 2) Generate fresh lockfile from the supplied -fs-mirror for the declared CI platform matrix
        cmd = [tf_bin, "providers", "lock", "-no-color", f"-fs-mirror={mirror_dir}", *[f"-platform={p}" for p in platforms]]
        proc = subprocess.run(
            cmd, cwd=work, env=_isolated_tf_env(work, mirror_dir), capture_output=True, text=True, encoding="utf-8", timeout=30, check=False
        )
        combined = (proc.stdout or "") + "\n" + (proc.stderr or "")
        if "(unauthenticated)" in combined:
            unauthenticated = True
        if proc.returncode != 0:
            findings.append(
                LockAuditFinding(
                    "MIRROR_LOCK_FAILED",
                    "ERROR",
                    f"terraform providers lock failed for platform matrix {platforms}: {combined.strip()}",
                )
            )
            return TerraformLockAuditReport(
                status="FAIL",
                platforms_checked=platforms,
                candidate_hashes=candidate_hashes,
                unauthenticated_mirror_warning=unauthenticated,
                findings=findings,
            )

        generated_lock = parse_lockfile((work / ".terraform.lock.hcl").read_text(encoding="utf-8"))
        if generated_lock is None:
            return TerraformLockAuditReport(
                status="FAIL",
                platforms_checked=platforms,
                candidate_hashes=candidate_hashes,
                findings=[LockAuditFinding("GENERATED_LOCK_PARSE_ERROR", "ERROR", "Terraform produced unreadable .terraform.lock.hcl")],
            )
        if set(generated_lock) != set(required_providers):
            findings.append(
                LockAuditFinding(
                    "GENERATED_PROVIDER_MISMATCH",
                    "ERROR",
                    f"Generated lock providers {sorted(generated_lock)} != expected {sorted(required_providers)}",
                )
            )
        for addr, expected_ver in required_providers.items():
            gen_entry = generated_lock.get(addr)
            if not gen_entry:
                continue
            if str(gen_entry["version"]) != expected_ver:
                findings.append(
                    LockAuditFinding("GENERATED_VERSION_MISMATCH", "ERROR", f"Generated provider {addr!r} version {gen_entry['version']!r} != {expected_ver!r}")
                )
            gen_h = set(gen_entry["hashes"])  # type: ignore[arg-type]
            if not gen_h:
                findings.append(
                    LockAuditFinding("EMPTY_GENERATED_HASHES", "ERROR", f"Generated lockfile contains zero hashes for {addr!r}")
                )
                continue
            mirror_hashes[addr] = gen_h
            cand_h = candidate_hashes[addr]
            if not (gen_h <= cand_h):
                findings.append(
                    LockAuditFinding(
                        "CHECKSUM_MISMATCH",
                        "ERROR",
                        f"Provider {addr!r} candidate lockfile missing or mismatched mirror hashes: missing={sorted(gen_h - cand_h)}",
                    )
                )

    return TerraformLockAuditReport(
        status="FAIL" if findings else "PASS",
        platforms_checked=platforms,
        candidate_hashes=candidate_hashes,
        mirror_hashes=mirror_hashes,
        unauthenticated_mirror_warning=unauthenticated,
        findings=findings,
    )


def _create_mirror(base: Path, *, platforms: list[str], payload_suffix: str = "clean") -> Path:
    mirror = base / "mirror"
    prov_dir = mirror / "registry.terraform.io" / "example" / "mock"
    prov_dir.mkdir(parents=True, exist_ok=True)
    for plat in platforms:
        zpath = prov_dir / f"terraform-provider-mock_1.0.0_{plat}.zip"
        exe = "terraform-provider-mock_v1.0.0.exe" if plat.startswith("windows") else "terraform-provider-mock_v1.0.0"
        with ZipFile(zpath, "w") as zf:
            info = ZipInfo(exe)
            info.create_system = 3
            info.external_attr = 0o100755 << 16
            zf.writestr(info, f"binary-{plat}-{payload_suffix}".encode("utf-8"))
    return mirror


VERSIONS_TF = """\
terraform {
  required_providers {
    mock = {
      source  = "example/mock"
      version = "1.0.0"
    }
  }
}
"""


def _generate_baseline_lock(mirror: Path, platforms: list[str]) -> str:
    tf_bin = resolve_terraform_bin()
    with tempfile.TemporaryDirectory(prefix="tf-lock-gen-") as tmp:
        work = Path(tmp)
        (work / "versions.tf").write_text(VERSIONS_TF, encoding="utf-8")
        proc = subprocess.run(
            [tf_bin, "providers", "lock", "-no-color", f"-fs-mirror={mirror}", *[f"-platform={p}" for p in platforms]],
            cwd=work,
            env=_isolated_tf_env(work, mirror),
            capture_output=True,
            text=True,
            timeout=30,
            check=True,
        )
        assert proc.returncode == 0
        return (work / ".terraform.lock.hcl").read_text(encoding="utf-8")


def test_terraform_version_and_multiplatform_lockfile_pass(tmp_path: Path) -> None:
    proc = subprocess.run([resolve_terraform_bin(), "version"], capture_output=True, text=True, timeout=10, check=True)
    assert "Terraform v1." in proc.stdout

    platforms = ["linux_amd64", "windows_amd64", "darwin_arm64"]
    mirror = _create_mirror(tmp_path, platforms=platforms)
    lock_hcl = _generate_baseline_lock(mirror, platforms)

    report = audit_lockfile_against_mirror(
        versions_tf=VERSIONS_TF,
        candidate_lock_hcl=lock_hcl,
        required_providers={"registry.terraform.io/example/mock": "1.0.0"},
        platforms=platforms,
        mirror_dir=mirror,
    )
    assert report.status == "PASS", report.findings
    assert report.unauthenticated_mirror_warning is True
    assert len(report.candidate_hashes["registry.terraform.io/example/mock"]) == 3
    # Confirm lockfile hashes do not embed per-platform OS/arch names
    assert all("linux" not in h and "darwin" not in h and "windows" not in h for h in report.candidate_hashes["registry.terraform.io/example/mock"])


def test_missing_platform_package_fails_lock_audit(tmp_path: Path) -> None:
    full_platforms = ["linux_amd64", "windows_amd64", "darwin_arm64"]
    mirror = _create_mirror(tmp_path / "full", platforms=full_platforms)
    lock_hcl = _generate_baseline_lock(mirror, full_platforms)

    incomplete_mirror = _create_mirror(tmp_path / "incomplete", platforms=["linux_amd64", "windows_amd64"])
    report = audit_lockfile_against_mirror(
        versions_tf=VERSIONS_TF,
        candidate_lock_hcl=lock_hcl,
        required_providers={"registry.terraform.io/example/mock": "1.0.0"},
        platforms=full_platforms,
        mirror_dir=incomplete_mirror,
    )
    assert report.status == "FAIL"
    assert "MIRROR_LOCK_FAILED" in {f.code for f in report.findings}


def test_altered_mirror_zip_checksum_mismatch_detected(tmp_path: Path) -> None:
    platforms = ["linux_amd64", "windows_amd64"]
    mirror = _create_mirror(tmp_path, platforms=platforms, payload_suffix="original")
    baseline_lock = _generate_baseline_lock(mirror, platforms)

    # Mutate linux_amd64 provider zip contents in the mirror without updating candidate lockfile
    _create_mirror(tmp_path, platforms=["linux_amd64"], payload_suffix="tampered")

    report = audit_lockfile_against_mirror(
        versions_tf=VERSIONS_TF,
        candidate_lock_hcl=baseline_lock,
        required_providers={"registry.terraform.io/example/mock": "1.0.0"},
        platforms=platforms,
        mirror_dir=mirror,
    )
    assert report.status == "FAIL"
    assert "CHECKSUM_MISMATCH" in {f.code for f in report.findings}


def test_missing_provider_and_malformed_lockfile_classification(tmp_path: Path) -> None:
    platforms = ["linux_amd64"]
    mirror = _create_mirror(tmp_path, platforms=platforms)
    lock_hcl = _generate_baseline_lock(mirror, platforms)

    missing_report = audit_lockfile_against_mirror(
        versions_tf=VERSIONS_TF,
        candidate_lock_hcl=lock_hcl,
        required_providers={"registry.terraform.io/hashicorp/null": "3.2.2"},
        platforms=platforms,
        mirror_dir=mirror,
    )
    assert missing_report.status == "FAIL"
    assert "MISSING_LOCK_PROVIDER" in {f.code for f in missing_report.findings}

    assert (
        audit_lockfile_against_mirror(
            versions_tf=VERSIONS_TF,
            candidate_lock_hcl="not valid lock hcl",
            required_providers={"registry.terraform.io/example/mock": "1.0.0"},
            platforms=platforms,
            mirror_dir=mirror,
        ).status
        == "INVALID_INPUT"
    )


def test_reject_trailing_hcl_garbage_comment_checksum_and_empty_platform_matrix(tmp_path: Path) -> None:
    platforms = ["linux_amd64"]
    mirror = _create_mirror(tmp_path, platforms=platforms)
    lock_hcl = _generate_baseline_lock(mirror, platforms)

    trailing_garbage = lock_hcl + "\nbroken_trailing_token\n"
    assert parse_lockfile(trailing_garbage) is None
    assert (
        audit_lockfile_against_mirror(
            versions_tf=VERSIONS_TF,
            candidate_lock_hcl=trailing_garbage,
            required_providers={"registry.terraform.io/example/mock": "1.0.0"},
            platforms=platforms,
            mirror_dir=mirror,
        ).status
        == "INVALID_INPUT"
    )

    comment_only_hash = 'provider "registry.terraform.io/example/mock" {\n  version = "1.0.0"\n  hashes = [\n    # "h1:fakeInComment="\n  ]\n}\n'
    res_comment = audit_lockfile_against_mirror(
        versions_tf=VERSIONS_TF,
        candidate_lock_hcl=comment_only_hash,
        required_providers={"registry.terraform.io/example/mock": "1.0.0"},
        platforms=platforms,
        mirror_dir=mirror,
    )
    assert res_comment.status == "FAIL" and "EMPTY_LOCK_HASHES" in {f.code for f in res_comment.findings}

    assert (
        audit_lockfile_against_mirror(
            versions_tf=VERSIONS_TF,
            candidate_lock_hcl=lock_hcl,
            required_providers={"registry.terraform.io/example/mock": "1.0.0"},
            platforms=[],
            mirror_dir=mirror,
        ).status
        == "INVALID_INPUT"
    )
```
