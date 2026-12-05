# Local `promtool test rules` Verification Harness

This self-contained Python `pytest` module runs the real pinned **`promtool test rules`** binary (`promtool==3.16.0`) inside isolated temporary workspaces to verify Prometheus alerting rules (`for:` persistence, clearing before firing, evaluation boundaries, labels/annotations, missing series, and real passing/failing exit codes).

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `pytest==9.1.1` and **`promtool==3.16.0`**:

```bash
pip install pytest==9.1.1
promtool --version            # verify promtool 3.16.0 is on PATH (or set PROMTOOL_BIN)
pytest -W error -v test_promtool_rules.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/prometheus-alert-rule-testing/references/promtool-test-rules-harness.md"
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
cp out/block1.py test_promtool_rules.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

import pytest


PINNED_PROMTOOL_VERSION = "3.16.0"


def resolve_promtool_bin() -> str:
    candidate = os.environ.get("PROMTOOL_BIN") or shutil.which("promtool")
    if not candidate:
        pytest.fail("promtool binary not found on PATH and PROMTOOL_BIN is unset")
    return candidate


def _confine_workspace_filename(workdir: Path, rel_name: str, *, label: str) -> Path:
    if not isinstance(rel_name, str) or not rel_name.strip() or "\\" in rel_name or "/" in rel_name or rel_name.startswith("."):
        raise ValueError(f"{label} must be a plain relative filename confined to temporary workspace: {rel_name!r}")
    root = workdir.resolve()
    target = (root / rel_name).resolve()
    if target.parent != root or not target.is_relative_to(root):
        raise ValueError(f"{label} escapes temporary workspace: {rel_name!r}")
    return target


def _validate_rule_files_confined(workdir: Path, test_yaml: str) -> None:
    """Reject rule_files path traversal or absolute paths before invoking promtool on trusted fixtures."""
    in_rule_files = False
    for raw_line in test_yaml.splitlines():
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if stripped.startswith("rule_files:"):
            in_rule_files = True
            rhs = stripped[len("rule_files:") :].strip()
            if rhs.startswith("[") and rhs.endswith("]"):
                for part in rhs[1:-1].split(","):
                    tok = part.strip().strip("'\"")
                    if tok:
                        _confine_workspace_filename(workdir, tok, label="rule_files entry")
                in_rule_files = False
            continue
        if in_rule_files:
            if not raw_line.startswith((" ", "\t", "-")):
                in_rule_files = False
                continue
            m = re.match(r"^\s*-\s+([^\s#]+)\s*(?:#.*)?$", raw_line)
            if m:
                _confine_workspace_filename(workdir, m.group(1).strip("'\""), label="rule_files entry")


@dataclass(frozen=True)
class PromtoolRunResult:
    returncode: int
    stdout: str
    stderr: str
    classification: str  # "PASS" | "FAIL" | "INVALID_INPUT"


def run_promtool_test_rules(rules_yaml: str, test_yaml: str, *, rules_filename: str = "alerts.yml") -> PromtoolRunResult:
    """Run pinned promtool test rules inside an isolated temp dir on trusted synthetic fixtures."""
    promtool = resolve_promtool_bin()
    with tempfile.TemporaryDirectory(prefix="promtool-test-") as tmp:
        workdir = Path(tmp)
        rules_path = _confine_workspace_filename(workdir, rules_filename, label="rules_filename")
        _validate_rule_files_confined(workdir, test_yaml)
        rules_path.write_text(rules_yaml, encoding="utf-8")
        test_path = workdir / "alerts_test.yml"
        test_path.write_text(test_yaml, encoding="utf-8")
        proc = subprocess.run(
            [promtool, "test", "rules", str(test_path)],
            cwd=workdir,
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=15,
            check=False,
        )
    combined = (proc.stdout or "") + "\n" + (proc.stderr or "")
    if proc.returncode == 0:
        classification = "PASS"
    elif "error parsing" in combined.lower() or "yaml:" in combined.lower() or "err reading file" in combined.lower():
        classification = "INVALID_INPUT"
    else:
        classification = "FAIL"
    return PromtoolRunResult(
        returncode=proc.returncode,
        stdout=proc.stdout or "",
        stderr=proc.stderr or "",
        classification=classification,
    )


RULES_YAML = """\
groups:
  - name: service_alerts
    interval: 1m
    rules:
      - alert: HighErrorRate
        expr: http_errors_per_sec > 5
        for: 2m
        labels:
          severity: page
          team: checkout
        annotations:
          summary: "High errors on {{ $labels.service }}"
          description: "Observed {{ $value }} errors/s for {{ $labels.service }}"
      - alert: PaymentsTargetAbsent
        expr: absent(up{job="payments"}) == 1
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Payments metrics series missing"
"""


PASSING_TESTS_YAML = """\
rule_files:
  - alerts.yml
evaluation_interval: 1m

tests:
  # 1. Pending at 1m and 2m, fires strictly at 3m after full 2m `for` persistence
  - interval: 1m
    input_series:
      - series: 'http_errors_per_sec{service="api"}'
        values: '0 6 8 7 7'
    alert_rule_test:
      - eval_time: 1m
        alertname: HighErrorRate
        exp_alerts: []
      - eval_time: 2m
        alertname: HighErrorRate
        exp_alerts: []
      - eval_time: 3m
        alertname: HighErrorRate
        exp_alerts:
          - exp_labels:
              severity: page
              team: checkout
              service: api
            exp_annotations:
              summary: "High errors on api"
              description: "Observed 7 errors/s for api"

  # 2. Clears before `for: 2m` expires -> never fires
  - interval: 1m
    input_series:
      - series: 'http_errors_per_sec{service="api"}'
        values: '0 9 9 2 2'
    alert_rule_test:
      - eval_time: 2m
        alertname: HighErrorRate
        exp_alerts: []
      - eval_time: 3m
        alertname: HighErrorRate
        exp_alerts: []
      - eval_time: 4m
        alertname: HighErrorRate
        exp_alerts: []

  # 3. Missing series past Prometheus's 5m lookback (t-5m, t]: sample at 0m expires at 5m, absent() fires at 7m
  - interval: 1m
    input_series:
      - series: 'http_errors_per_sec{service="api"}'
        values: '0 8 8 _x8'
      - series: 'up{job="payments"}'
        values: '1 _x9'
    alert_rule_test:
      - eval_time: 8m
        alertname: HighErrorRate
        exp_alerts: []
      - eval_time: 6m
        alertname: PaymentsTargetAbsent
        exp_alerts: []
      - eval_time: 7m
        alertname: PaymentsTargetAbsent
        exp_alerts:
          - exp_labels:
              job: payments
              severity: critical
            exp_annotations:
              summary: "Payments metrics series missing"

  # 4. Completely absent series starts pending at 0m and fires at 2m
  - interval: 1m
    input_series: []
    alert_rule_test:
      - eval_time: 1m
        alertname: PaymentsTargetAbsent
        exp_alerts: []
      - eval_time: 2m
        alertname: PaymentsTargetAbsent
        exp_alerts:
          - exp_labels:
              job: payments
              severity: critical
            exp_annotations:
              summary: "Payments metrics series missing"
"""


def test_promtool_version_is_available() -> None:
    promtool = resolve_promtool_bin()
    proc = subprocess.run([promtool, "--version"], capture_output=True, text=True, timeout=10, check=True)
    m = re.search(r"promtool,\s+version\s+(\d+\.\d+\.\d+)", proc.stdout)
    assert m is not None and m.group(1) == PINNED_PROMTOOL_VERSION, f"Expected promtool {PINNED_PROMTOOL_VERSION}, got {proc.stdout!r}"


def test_workspace_confinement_rejects_path_traversal() -> None:
    with pytest.raises(ValueError, match="confined to temporary workspace"):
        run_promtool_test_rules(RULES_YAML, PASSING_TESTS_YAML, rules_filename="../escape.yml")
    with pytest.raises(ValueError, match="confined to temporary workspace"):
        run_promtool_test_rules(RULES_YAML, "rule_files:\n  - ../escape.yml\ntests: []\n")


def test_passing_alert_suite_exits_zero() -> None:
    res = run_promtool_test_rules(RULES_YAML, PASSING_TESTS_YAML)
    assert res.returncode == 0, f"Unexpected failure:\n{res.stdout}\n{res.stderr}"
    assert res.classification == "PASS"
    assert "SUCCESS" in res.stdout


def test_failing_for_duration_mutation_exits_nonzero() -> None:
    broken_rules = RULES_YAML.replace("for: 2m", "for: 5m", 1)
    res = run_promtool_test_rules(broken_rules, PASSING_TESTS_YAML)
    assert res.returncode == 1
    assert res.classification == "FAIL"
    assert "FAILED" in (res.stdout + res.stderr)


def test_failing_annotation_mismatch_exits_nonzero() -> None:
    wrong_expected_yaml = PASSING_TESTS_YAML.replace('summary: "High errors on api"', 'summary: "Wrong expected summary"')
    res = run_promtool_test_rules(RULES_YAML, wrong_expected_yaml)
    assert res.returncode == 1
    assert res.classification == "FAIL"
    assert "FAILED" in (res.stdout + res.stderr)


def test_failing_early_eval_boundary_expectation() -> None:
    # Claiming the alert already fires at eval_time: 2m when breach starts at 1m must FAIL
    premature_fire_test = """\
rule_files:
  - alerts.yml
evaluation_interval: 1m
tests:
  - interval: 1m
    input_series:
      - series: 'http_errors_per_sec{service="api"}'
        values: '0 6 6 6'
    alert_rule_test:
      - eval_time: 2m
        alertname: HighErrorRate
        exp_alerts:
          - exp_labels:
              severity: page
              team: checkout
              service: api
            exp_annotations:
              summary: "High errors on api"
              description: "Observed 6 errors/s for api"
"""
    res = run_promtool_test_rules(RULES_YAML, premature_fire_test)
    assert res.returncode == 1
    assert res.classification == "FAIL"
    assert "FAILED" in (res.stdout + res.stderr)


def test_malformed_test_yaml_reports_invalid_input() -> None:
    res = run_promtool_test_rules(RULES_YAML, "rule_files: [alerts.yml\nbad_yaml: :::")
    assert res.returncode != 0
    assert res.classification == "INVALID_INPUT"
```
