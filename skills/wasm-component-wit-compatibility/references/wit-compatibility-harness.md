# Local WebAssembly Component WIT Compatibility Harness

This self-contained Python `pytest` module drives the real pinned **`wasm-tools==1.263.0`** binary (`component wit --json`, `component semver-check`, `parse`, `component embed`, `component new`, `validate`) to resolve and diff WIT worlds and binary `.wasm` components without regex scraping over interface text or executing any Wasm code.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `pytest==9.1.1` and **`wasm-tools==1.263.0`**:

```bash
pip install pytest==9.1.1
wasm-tools --version          # verify wasm-tools 1.263.0 is on PATH (or set WASM_TOOLS_BIN)
pytest -W error -v test_wit_compatibility.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/wasm-component-wit-compatibility/references/wit-compatibility-harness.md"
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
cp out/block1.py test_wit_compatibility.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from typing import Any

import pytest


def resolve_wasm_tools() -> str:
    candidate = os.environ.get("WASM_TOOLS_BIN") or shutil.which("wasm-tools")
    if not candidate:
        pytest.fail("wasm-tools binary not found on PATH and WASM_TOOLS_BIN is unset")
    return candidate


@dataclass(frozen=True)
class WorldSummary:
    world_name: str
    package_names: list[str]
    imports: dict[str, dict[str, Any]]
    exports: dict[str, dict[str, Any]]


@dataclass
class WitCompatibilityReport:
    status: str  # "COMPATIBLE" | "BREAKING" | "INVALID_INPUT" | "UNSUPPORTED"
    direction: str = "NEW_COMPONENT_ON_OLD_HOST"
    semver_check_ok: bool | None = None
    removed_exports: list[str] = field(default_factory=list)
    added_required_imports: list[str] = field(default_factory=list)
    changed_contracts: list[str] = field(default_factory=list)
    details: list[str] = field(default_factory=list)
    abi_boundary_note: str = (
        "WIT structural and semver checks do not prove universal ABI memory-layout compatibility or behavioral equivalence."
    )


def _run_wt(args: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [resolve_wasm_tools(), *args],
        cwd=cwd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=15,
        check=False,
    )


def _canonical_type(type_ref: Any, ast: dict[str, Any], visited: frozenset[int] = frozenset()) -> Any:
    if type_ref is None or isinstance(type_ref, str):
        return type_ref
    if not isinstance(type_ref, int):
        return {"unsupported_type_ref": type(type_ref).__name__}
    if type_ref in visited or not (0 <= type_ref < len(ast.get("types", []))):
        return {"cycle_or_invalid_type_id": True}
    seen = visited | {type_ref}
    t_obj = ast["types"][type_ref]
    kind = t_obj.get("kind")

    owner_iface = None
    owner = t_obj.get("owner")
    if isinstance(owner, dict) and isinstance(owner.get("interface"), int):
        iface = ast["interfaces"][owner["interface"]]
        pkg = ast["packages"][iface["package"]]["name"].split("@", 1)[0]
        owner_iface = f"{pkg}/{iface.get('name')}" if iface.get("name") else pkg

    if kind == "resource":
        return {"resource": t_obj.get("name"), "owner": owner_iface}
    if isinstance(kind, dict):
        if "type" in kind:
            return {"alias": t_obj.get("name"), "target": _canonical_type(kind["type"], ast, seen)}
        if "handle" in kind:
            handle = kind["handle"]
            mode = "own" if "own" in handle else "borrow"
            return {mode: _canonical_type(handle[mode], ast, seen)}
        if "result" in kind:
            res = kind["result"]
            return {"result": {"ok": _canonical_type(res.get("ok"), ast, seen), "err": _canonical_type(res.get("err"), ast, seen)}}
        if "option" in kind:
            return {"option": _canonical_type(kind["option"], ast, seen)}
        if "list" in kind:
            return {"list": _canonical_type(kind["list"], ast, seen)}
        if "record" in kind:
            return {"record": [(f["name"], _canonical_type(f["type"], ast, seen)) for f in kind["record"]["fields"]]}
        if "tuple" in kind:
            return {"tuple": [_canonical_type(t, ast, seen) for t in kind["tuple"]["types"]]}
        if "variant" in kind:
            return {"variant": [(c["name"], _canonical_type(c.get("type"), ast, seen)) for c in kind["variant"]["cases"]]}
        if "enum" in kind:
            return {"enum": [c["name"] for c in kind["enum"]["cases"]]}
        if "flags" in kind:
            return {"flags": [f["name"] for f in kind["flags"]["flags"]]}
        return {"unsupported_type_kind": sorted(kind.keys())}
    return {"unsupported_type_kind": str(kind)}


def _has_unsupported_type(canon: Any) -> bool:
    if isinstance(canon, dict):
        if "unsupported_type_kind" in canon or "unsupported_type_ref" in canon:
            return True
        return any(_has_unsupported_type(v) for v in canon.values())
    if isinstance(canon, (list, tuple)):
        return any(_has_unsupported_type(v) for v in canon)
    return False


def _canonical_func_kind(kind_obj: Any, ast: dict[str, Any]) -> Any:
    if isinstance(kind_obj, dict):
        return {k: _canonical_type(v, ast) for k, v in kind_obj.items()}
    return kind_obj


def _canonical_func(func_obj: dict[str, Any], ast: dict[str, Any]) -> dict[str, Any]:
    return {
        "kind": _canonical_func_kind(func_obj.get("kind"), ast),
        "params": [(p["name"], _canonical_type(p["type"], ast)) for p in func_obj.get("params", [])],
        "result": _canonical_type(func_obj.get("result"), ast),
    }


def _canonical_item_map(items: dict[str, Any], ast: dict[str, Any]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for key, val in items.items():
        if "function" in val:
            out[key] = {"kind": "function", "sig": _canonical_func(val["function"], ast)}
        elif "interface" in val:
            iface_idx = val["interface"]["id"]
            iface = ast["interfaces"][iface_idx]
            pkg_name = ast["packages"][iface["package"]]["name"]
            iface_name = iface.get("name")
            canon_key = (
                f"{pkg_name}/{iface_name}"
                if iface_name and key == f"interface-{iface_idx}"
                else key
            )
            if canon_key in out or (canon_key != key and canon_key in items):
                raise ValueError(f"Ambiguous WIT world item identity {canon_key!r}")
            funcs = {fn: _canonical_func(fobj, ast) for fn, fobj in iface.get("functions", {}).items()}
            types = {tn: _canonical_type(tid, ast) for tn, tid in iface.get("types", {}).items()}
            out[canon_key] = {"kind": "interface", "package": pkg_name, "functions": funcs, "types": types}
        elif "type" in val:
            out[key] = {"kind": "type", "def": _canonical_type(val["type"], ast)}
        else:
            out[key] = {"kind": "unsupported_item", "keys": sorted(val.keys()) if isinstance(val, dict) else [type(val).__name__]}
    return out


def parse_wit_ast(target_path: Path) -> tuple[dict[str, Any] | None, str | None]:
    target_path = target_path.resolve()
    proc = _run_wt(["component", "wit", str(target_path), "--json"], cwd=target_path.parent)
    if proc.returncode != 0:
        err = (proc.stderr or proc.stdout).strip()
        if "not a component" in err.lower() or "expected a component" in err.lower():
            return None, f"UNSUPPORTED:{err}"
        return None, f"INVALID_INPUT:{err}"
    return json.loads(proc.stdout), None


def summarize_world(ast: dict[str, Any], world_name: str) -> WorldSummary:
    matches = [w for w in ast.get("worlds", []) if w.get("name") == world_name]
    if not matches:
        raise ValueError(f"World {world_name!r} not found in resolved WIT AST")
    world = matches[0]
    return WorldSummary(
        world_name=world_name,
        package_names=[p["name"] for p in ast.get("packages", [])],
        imports=_canonical_item_map(world.get("imports", {}), ast),
        exports=_canonical_item_map(world.get("exports", {}), ast),
    )


def diff_world_summaries(
    old_sum: WorldSummary,
    new_sum: WorldSummary,
    *,
    semver_ok: bool | None = None,
    details: list[str] | None = None,
) -> WitCompatibilityReport:
    """Compare resolved WIT WorldSummary structures without referencing unresolved numeric AST type IDs."""
    removed_exports = sorted(set(old_sum.exports) - set(new_sum.exports))
    added_required_imports = sorted(set(new_sum.imports) - set(old_sum.imports))
    changed_contracts: list[str] = []
    unsupported_found = False

    def _check_interface_diff(role: str, name: str, old_if: dict[str, Any], new_if: dict[str, Any]) -> None:
        nonlocal unsupported_found
        for side_if in (old_if, new_if):
            if _has_unsupported_type(side_if):
                unsupported_found = True
        missing_funcs = sorted(set(old_if["functions"]) - set(new_if["functions"])) if role == "export" else []
        for mf in missing_funcs:
            changed_contracts.append(f"{role} {name}.{mf}: removed interface function")
        if role == "import":
            added_funcs = sorted(set(new_if["functions"]) - set(old_if["functions"]))
            for af in added_funcs:
                changed_contracts.append(f"import {name}.{af}: added required import function")
        for fn in sorted(set(old_if["functions"]) & set(new_if["functions"])):
            if old_if["functions"][fn] != new_if["functions"][fn]:
                changed_contracts.append(f"{role} {name}.{fn}: signature changed")

        missing_types = sorted(set(old_if["types"]) - set(new_if["types"])) if role == "export" else []
        for mt in missing_types:
            changed_contracts.append(f"{role} {name}.{mt}: removed type definition")
        if role == "import":
            added_types = sorted(set(new_if["types"]) - set(old_if["types"]))
            for at in added_types:
                changed_contracts.append(f"import {name}.{at}: added imported type definition")
        for tn in sorted(set(old_if["types"]) & set(new_if["types"])):
            if old_if["types"][tn] != new_if["types"][tn]:
                changed_contracts.append(f"{role} {name}.{tn}: type definition changed {old_if['types'][tn]} -> {new_if['types'][tn]}")

        if old_if["package"] != new_if["package"]:
            changed_contracts.append(f"{role} {name}: package changed {old_if['package']} -> {new_if['package']}")

    for exp_name in sorted(set(old_sum.exports) & set(new_sum.exports)):
        old_exp, new_exp = old_sum.exports[exp_name], new_sum.exports[exp_name]
        if _has_unsupported_type(old_exp) or _has_unsupported_type(new_exp) or old_exp["kind"] == "unsupported_item" or new_exp["kind"] == "unsupported_item":
            unsupported_found = True
        if old_exp["kind"] != new_exp["kind"]:
            changed_contracts.append(f"export {exp_name}: kind changed {old_exp['kind']} -> {new_exp['kind']}")
        elif old_exp["kind"] == "function" and old_exp["sig"] != new_exp["sig"]:
            changed_contracts.append(f"export func {exp_name}: {old_exp['sig']} -> {new_exp['sig']}")
        elif old_exp["kind"] == "type" and old_exp["def"] != new_exp["def"]:
            changed_contracts.append(f"export type {exp_name}: {old_exp['def']} -> {new_exp['def']}")
        elif old_exp["kind"] == "interface":
            _check_interface_diff("export", exp_name, old_exp, new_exp)

    for imp_name in sorted(set(old_sum.imports) & set(new_sum.imports)):
        old_imp, new_imp = old_sum.imports[imp_name], new_sum.imports[imp_name]
        if _has_unsupported_type(old_imp) or _has_unsupported_type(new_imp) or old_imp["kind"] == "unsupported_item" or new_imp["kind"] == "unsupported_item":
            unsupported_found = True
        if old_imp["kind"] != new_imp["kind"]:
            changed_contracts.append(f"import {imp_name}: kind changed {old_imp['kind']} -> {new_imp['kind']}")
        elif old_imp["kind"] == "function" and old_imp["sig"] != new_imp["sig"]:
            changed_contracts.append(f"import func {imp_name}: {old_imp['sig']} -> {new_imp['sig']}")
        elif old_imp["kind"] == "type" and old_imp["def"] != new_imp["def"]:
            changed_contracts.append(f"import type {imp_name}: {old_imp['def']} -> {new_imp['def']}")
        elif old_imp["kind"] == "interface":
            _check_interface_diff("import", imp_name, old_imp, new_imp)

    if unsupported_found:
        return WitCompatibilityReport(
            status="UNSUPPORTED",
            semver_check_ok=semver_ok,
            removed_exports=removed_exports,
            added_required_imports=added_required_imports,
            changed_contracts=changed_contracts,
            details=list(details or []) + ["Unsupported WIT item or type kind encountered"],
        )

    is_breaking = bool(removed_exports or added_required_imports or changed_contracts or semver_ok is False)
    return WitCompatibilityReport(
        status="BREAKING" if is_breaking else "COMPATIBLE",
        semver_check_ok=semver_ok,
        removed_exports=removed_exports,
        added_required_imports=added_required_imports,
        changed_contracts=changed_contracts,
        details=list(details or []),
    )


def compare_wit_worlds(
    prev_target: Path,
    prev_world: str,
    new_target: Path,
    new_world: str,
    *,
    run_semver_check: bool = False,
) -> WitCompatibilityReport:
    prev_target = prev_target.resolve()
    new_target = new_target.resolve()
    prev_ast, prev_err = parse_wit_ast(prev_target)
    if prev_err is not None or prev_ast is None:
        status, msg = (prev_err or "INVALID_INPUT:unknown").split(":", 1)
        return WitCompatibilityReport(status=status, details=[msg])

    new_ast, new_err = parse_wit_ast(new_target)
    if new_err is not None or new_ast is None:
        status, msg = (new_err or "INVALID_INPUT:unknown").split(":", 1)
        return WitCompatibilityReport(status=status, details=[msg])

    try:
        old_sum = summarize_world(prev_ast, prev_world)
        new_sum = summarize_world(new_ast, new_world)
    except ValueError as exc:
        return WitCompatibilityReport(status="INVALID_INPUT", details=[str(exc)])

    semver_ok: bool | None = None
    details: list[str] = []
    if run_semver_check:
        if prev_target.resolve() != new_target.resolve() or prev_target.suffix == ".wasm":
            return WitCompatibilityReport(
                status="UNSUPPORTED",
                details=["wasm-tools component semver-check requires prev_world and new_world in the same WIT source path"],
            )
        # In wasm-tools component semver-check, --prev <COMPONENT_WORLD> --new <HOST_WORLD> checks whether
        # a component implementing <COMPONENT_WORLD> satisfies a host built for <HOST_WORLD>.
        sc = _run_wt(
            ["component", "semver-check", "--prev", new_world, "--new", prev_world, str(prev_target)],
            cwd=prev_target.parent,
        )
        semver_ok = sc.returncode == 0
        if sc.stderr.strip():
            details.append(sc.stderr.strip())

    return diff_world_summaries(old_sum, new_sum, semver_ok=semver_ok, details=details)


def test_wasm_tools_version() -> None:
    proc = subprocess.run([resolve_wasm_tools(), "--version"], capture_output=True, text=True, timeout=10, check=True)
    assert "wasm-tools 1." in proc.stdout


def test_compatible_additive_export_and_version_metadata(tmp_path: Path) -> None:
    wit_file = tmp_path / "service.wit"
    wit_file.write_text(
        """package example:svc@1.0.0;

interface kv {
  resource store {
    constructor(ns: string);
    get: func(k: string) -> option<string>;
  }
}

world svc-v1 {
  import kv;
  export ping: func() -> string;
}

world svc-v2 {
  import kv;
  export ping: func() -> string;
  export version: func() -> u32;
}
""",
        encoding="utf-8",
    )
    report = compare_wit_worlds(wit_file, "svc-v1", wit_file, "svc-v2", run_semver_check=True)
    assert report.status == "COMPATIBLE"
    assert report.semver_check_ok is True
    assert report.removed_exports == []
    assert report.added_required_imports == []
    assert "universal ABI" in report.abi_boundary_note


def test_breaking_removed_export_new_import_param_and_resource_changes(tmp_path: Path) -> None:
    wit_base = tmp_path / "base.wit"
    wit_base.write_text(
        """package example:plugin@1.0.0;

interface logger {
  log: func(msg: string);
}

interface cache {
  resource bucket {
    constructor(name: string);
    read: func(key: string) -> option<string>;
  }
}

world base {
  import logger;
  export cache;
  export process: func(x: u32) -> u32;
  export health: func() -> bool;
}

world broken-removed-export {
  import logger;
  export cache;
  export process: func(x: u32) -> u32;
}

world broken-new-import {
  import logger;
  import clock: interface { now: func() -> u64; }
  export cache;
  export process: func(x: u32) -> u32;
  export health: func() -> bool;
}

world broken-param-type {
  import logger;
  export cache;
  export process: func(x: u64) -> u32;
  export health: func() -> bool;
}
""",
        encoding="utf-8",
    )

    wit_res_changed = tmp_path / "res_changed.wit"
    wit_res_changed.write_text(
        """package example:plugin@1.0.0;

interface logger {
  log: func(msg: string);
}

interface cache {
  resource bucket {
    constructor(name: string);
    read: func(key: string) -> result<string, u32>;
  }
}

world broken-resource-result {
  import logger;
  export cache;
  export process: func(x: u32) -> u32;
  export health: func() -> bool;
}
""",
        encoding="utf-8",
    )

    r_removed = compare_wit_worlds(wit_base, "base", wit_base, "broken-removed-export", run_semver_check=True)
    assert r_removed.status == "BREAKING"
    assert r_removed.semver_check_ok is False
    assert r_removed.removed_exports == ["health"]

    r_import = compare_wit_worlds(wit_base, "base", wit_base, "broken-new-import", run_semver_check=True)
    assert r_import.status == "BREAKING"
    assert r_import.semver_check_ok is False
    assert r_import.added_required_imports == ["clock"]

    r_param = compare_wit_worlds(wit_base, "base", wit_base, "broken-param-type", run_semver_check=True)
    assert r_param.status == "BREAKING"
    assert r_param.semver_check_ok is False
    assert any("export func process" in c for c in r_param.changed_contracts)

    r_res = compare_wit_worlds(wit_base, "base", wit_res_changed, "broken-resource-result")
    assert r_res.status == "BREAKING"
    assert any("cache" in c and "read" in c for c in r_res.changed_contracts)


def test_exported_interface_type_change_u32_to_string_detected_with_real_wasm_tools(tmp_path: Path) -> None:
    wit_a = tmp_path / "types_v1.wit"
    wit_a.write_text(
        """package example:tdiff@1.0.0;
interface schema {
  type record-id = u32;
  ping: func() -> bool;
}
world w1 {
  export schema;
}
""",
        encoding="utf-8",
    )
    wit_b = tmp_path / "types_v2.wit"
    wit_b.write_text(
        """package example:tdiff@1.0.0;
interface schema {
  type record-id = string;
  ping: func() -> bool;
}
world w2 {
  export schema;
}
""",
        encoding="utf-8",
    )
    res = compare_wit_worlds(wit_a, "w1", wit_b, "w2")
    assert res.status == "BREAKING"
    assert any("record-id" in c and "type definition changed" in c for c in res.changed_contracts)


def test_binary_wasm_component_inspection_without_execution(tmp_path: Path) -> None:
    wit_file = tmp_path / "comp.wit"
    wit_file.write_text("package example:bin@0.1.0;\nworld hello {\n  export greet: func() -> u32;\n}\n", encoding="utf-8")
    core_wat = tmp_path / "core.wat"
    core_wat.write_text('(module (func (export "greet") (result i32) i32.const 42))', encoding="utf-8")
    core_wasm = tmp_path / "core.wasm"
    embedded = tmp_path / "embedded.wasm"
    component = tmp_path / "component.wasm"

    assert _run_wt(["parse", str(core_wat), "-o", str(core_wasm)], tmp_path).returncode == 0
    assert _run_wt(["component", "embed", str(wit_file), str(core_wasm), "-o", str(embedded)], tmp_path).returncode == 0
    assert _run_wt(["component", "new", str(embedded), "-o", str(component)], tmp_path).returncode == 0
    assert _run_wt(["validate", "--features", "component-model", str(component)], tmp_path).returncode == 0

    # Extracted binary components expose their synthesized world as 'root'
    report = compare_wit_worlds(component, "root", wit_file, "hello")
    assert report.status == "COMPATIBLE"

    # Raw core wasm module (not a component) must be rejected as UNSUPPORTED/INVALID_INPUT, never crash
    core_report = compare_wit_worlds(core_wasm, "root", wit_file, "hello")
    assert core_report.status in ("UNSUPPORTED", "INVALID_INPUT")


def test_syntax_error_wit_returns_invalid_input(tmp_path: Path) -> None:
    bad_wit = tmp_path / "bad.wit"
    bad_wit.write_text("package example:broken;\nworld x { export foo: func( ; }\n", encoding="utf-8")
    report = compare_wit_worlds(bad_wit, "x", bad_wit, "x")
    assert report.status == "INVALID_INPUT"

def test_resolved_interface_keys_preserve_versions_and_aliases():
    ast = {
        "packages": [{"name": "example:lib@1.0.0"}, {"name": "example:lib@2.0.0"}],
        "interfaces": [{"package": 0, "name": "kv"}, {"package": 1, "name": "kv"}],
    }
    items = {
        "interface-0": {"interface": {"id": 0}},
        "interface-1": {"interface": {"id": 1}},
        "alias": {"interface": {"id": 0}},
    }
    assert set(_canonical_item_map(items, ast)) == {
        "example:lib@1.0.0/kv", "example:lib@2.0.0/kv", "alias"
    }


def test_new_component_can_drop_a_host_import_function():
    interface = {"kind": "interface", "package": "example:host@1.0.0", "types": {}}
    name = "example:host@1.0.0/kv"
    old = WorldSummary(world_name="old", package_names=[], imports={
        name: {**interface, "functions": {"get": {}, "old_only": {}}}
    }, exports={})
    new = WorldSummary(world_name="new", package_names=[], imports={
        name: {**interface, "functions": {"get": {}}}
    }, exports={})
    assert diff_world_summaries(old, new).status == "COMPATIBLE"


def test_relative_target_in_subdirectory(tmp_path, monkeypatch):
    folder = tmp_path / "wit"
    folder.mkdir()
    target = folder / "test.wit"
    target.write_text("package example:path; world demo {}", encoding="utf-8")
    monkeypatch.chdir(tmp_path)
    ast, error = parse_wit_ast(Path("wit/test.wit"))
    assert error is None
    assert ast["worlds"][0]["name"] == "demo"
```
