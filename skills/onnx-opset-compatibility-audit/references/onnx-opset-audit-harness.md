# Local ONNX Opset & Runtime Compatibility Harness

This self-contained Python `pytest` module builds synthetic ONNX protobuf graphs using **`onnx==1.23.2`** and verifies them against **`onnxruntime==1.31.0`** (`CPUExecutionProvider`), strictly separating structural graph validity, runtime session compatibility, numerical correctness, custom-operator/execution-provider limits, and malformed inputs.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `onnx==1.23.2`, `onnxruntime==1.31.0`, `numpy==2.5.3`, and `pytest==9.1.1`:

```bash
pip install onnx==1.23.2 onnxruntime==1.31.0 numpy==2.5.3 pytest==9.1.1
pytest -W error -v test_onnx_opset_audit.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/onnx-opset-compatibility-audit/references/onnx-opset-audit-harness.md"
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
cp out/block1.py test_onnx_opset_audit.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper
from onnx.onnx_pb import ModelProto
import onnxruntime as ort
import pytest


MAX_MODEL_BYTES = 16 * 1024 * 1024


@dataclass
class OnnxCompatibilityReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    ir_version: int | None = None
    opsets: dict[str, int] = field(default_factory=dict)
    graph_valid: bool = False
    runtime_session_ok: bool = False
    inference_executed: bool = False
    numerical_ok: bool | None = None
    numerical_status: str = "NOT_TESTED"  # "NOT_TESTED" | "INFERENCE_ONLY_NO_EXPECTED" | "MISSING_SAMPLE_INPUTS" | "PASS" | "FAIL"
    tested_provider: str = "CPUExecutionProvider"
    scope_note: str = "CPUExecutionProvider verification does not establish GPU, NPU, or production compatibility."
    errors: list[str] = field(default_factory=list)


def _validate_tensor_mapping(mapping: Any, label: str) -> str | None:
    if not isinstance(mapping, dict):
        return f"INVALID_{label}: must be a dict mapping tensor names to np.ndarray"
    for k, v in mapping.items():
        if not isinstance(k, str) or not k:
            return f"INVALID_{label}: tensor name must be a non-empty string, got {k!r}"
        if not isinstance(v, np.ndarray):
            return f"INVALID_{label}: value for {k!r} must be np.ndarray, got {type(v).__name__}"
    return None


def audit_onnx_bytes(
    model_bytes: bytes,
    *,
    sample_inputs: dict[str, np.ndarray] | None = None,
    expected_outputs: dict[str, np.ndarray] | None = None,
    atol: float = 1e-6,
) -> OnnxCompatibilityReport:
    """Audit trusted synthetic/in-memory ONNX bytes on CPUExecutionProvider without external data files."""
    if not isinstance(model_bytes, (bytes, bytearray)) or not model_bytes or len(model_bytes) > MAX_MODEL_BYTES:
        return OnnxCompatibilityReport(status="INVALID_INPUT", errors=["Empty or oversized ONNX payload"])

    if sample_inputs is not None:
        in_err = _validate_tensor_mapping(sample_inputs, "SAMPLE_INPUTS")
        if in_err:
            return OnnxCompatibilityReport(status="INVALID_INPUT", errors=[in_err])
    if expected_outputs is not None:
        out_err = _validate_tensor_mapping(expected_outputs, "EXPECTED_OUTPUTS")
        if out_err:
            return OnnxCompatibilityReport(status="INVALID_INPUT", errors=[out_err])

    try:
        model: ModelProto = onnx.load_from_string(bytes(model_bytes))
    except Exception as exc:
        return OnnxCompatibilityReport(status="INVALID_INPUT", errors=[f"Protobuf parse failure: {exc}"])

    if not model.graph.node and not model.graph.input:
        return OnnxCompatibilityReport(status="INVALID_INPUT", errors=["Parsed ONNX graph has no inputs or nodes"])

    opsets = {imp.domain or "ai.onnx": int(imp.version) for imp in model.opset_import}
    ir_version = int(model.ir_version)

    for init in model.graph.initializer:
        if init.data_location == TensorProto.EXTERNAL or init.external_data:
            return OnnxCompatibilityReport(
                status="UNSUPPORTED",
                ir_version=ir_version,
                opsets=opsets,
                errors=[f"EXTERNAL_DATA_UNSUPPORTED: initializer {init.name!r} uses external tensor storage"],
            )

    errors: list[str] = []

    graph_valid = False
    try:
        onnx.checker.check_model(model)
        graph_valid = True
    except Exception as exc:
        errors.append(f"ONNX_CHECKER_FAILED: {exc}")

    runtime_ok = False
    session: ort.InferenceSession | None = None
    try:
        opts = ort.SessionOptions()
        opts.log_severity_level = 3
        session = ort.InferenceSession(bytes(model_bytes), sess_options=opts, providers=["CPUExecutionProvider"])
        runtime_ok = True
    except Exception as exc:
        errors.append(f"ORT_SESSION_FAILED: {exc}")

    inference_executed = False
    numerical_ok: bool | None = None
    numerical_status = "NOT_TESTED"
    invalid_runtime_input = False

    if runtime_ok and session is not None:
        if expected_outputs is not None and sample_inputs is None:
            numerical_ok = False
            numerical_status = "MISSING_SAMPLE_INPUTS"
            errors.append("MISSING_SAMPLE_INPUTS: expected_outputs provided without sample_inputs")
        elif sample_inputs is not None:
            out_names = [o.name for o in session.get_outputs()]
            try:
                actual = session.run(out_names, sample_inputs)
                inference_executed = True
            except Exception as exc:
                invalid_runtime_input = True
                numerical_ok = False
                numerical_status = "FAIL"
                errors.append(f"INFERENCE_FAILED: {exc}")
                actual = []

            if inference_executed:
                if expected_outputs is None:
                    numerical_ok = None
                    numerical_status = "INFERENCE_ONLY_NO_EXPECTED"
                else:
                    numerical_ok = True
                    numerical_status = "PASS"
                    missing_exp = sorted(set(out_names) - set(expected_outputs))
                    extra_exp = sorted(set(expected_outputs) - set(out_names))
                    for name in missing_exp:
                        numerical_ok = False
                        numerical_status = "FAIL"
                        errors.append(f"MISSING_EXPECTED_OUTPUT: {name}")
                    for name in extra_exp:
                        numerical_ok = False
                        numerical_status = "FAIL"
                        errors.append(f"EXTRA_EXPECTED_OUTPUT: {name}")
                    for name, got in zip(out_names, actual):
                        if name not in expected_outputs:
                            continue
                        exp = expected_outputs[name]
                        if got.shape != exp.shape or not np.allclose(got, exp, atol=atol, rtol=1e-5):
                            numerical_ok = False
                            numerical_status = "FAIL"
                            errors.append(f"NUMERICAL_MISMATCH on {name}: got={got.tolist()} expected={exp.tolist()}")

    if not graph_valid or not runtime_ok:
        non_default_domains = [d for d in opsets if d != "ai.onnx"]
        is_unsupported = (ir_version > onnx.IR_VERSION) or bool(non_default_domains) or any("opset" in e.lower() for e in errors)
        status = "UNSUPPORTED" if is_unsupported and "ORT_SESSION_FAILED" in "\n".join(errors) else "FAIL"
    elif invalid_runtime_input or numerical_ok is False:
        status = "FAIL"
    else:
        status = "PASS"

    return OnnxCompatibilityReport(
        status=status,
        ir_version=ir_version,
        opsets=opsets,
        graph_valid=graph_valid,
        runtime_session_ok=runtime_ok,
        inference_executed=inference_executed,
        numerical_ok=numerical_ok,
        numerical_status=numerical_status,
        errors=errors,
    )


def _build_add_relu_model(*, ir_version: int = 10, opset: int = 21, bias_val: float = 1.0) -> bytes:
    x_info = helper.make_tensor_value_info("X", TensorProto.FLOAT, [1, 3])
    y_info = helper.make_tensor_value_info("Y", TensorProto.FLOAT, [1, 3])
    b_init = numpy_helper.from_array(np.array([bias_val, bias_val, bias_val], dtype=np.float32), name="B")
    add_node = helper.make_node("Add", ["X", "B"], ["Z"])
    relu_node = helper.make_node("Relu", ["Z"], ["Y"])
    graph = helper.make_graph([add_node, relu_node], "add_relu", [x_info], [y_info], initializer=[b_init])
    model = helper.make_model(graph, ir_version=ir_version, opset_imports=[helper.make_opsetid("", opset)])
    return model.SerializeToString()


def test_compatible_model_passes_checker_session_and_numerical_assertions() -> None:
    model_bytes = _build_add_relu_model(ir_version=10, opset=21, bias_val=1.0)
    x = np.array([[-2.0, 0.5, 3.0]], dtype=np.float32)
    expected_y = np.maximum(x + 1.0, 0.0)
    report = audit_onnx_bytes(model_bytes, sample_inputs={"X": x}, expected_outputs={"Y": expected_y})
    assert report.status == "PASS"
    assert report.ir_version == 10
    assert report.opsets == {"ai.onnx": 21}
    assert report.graph_valid is True
    assert report.runtime_session_ok is True
    assert report.numerical_ok is True
    assert report.tested_provider == "CPUExecutionProvider"


def test_graph_valid_does_not_prove_runtime_compatible_on_unsupported_opset() -> None:
    model_bytes = _build_add_relu_model(ir_version=10, opset=99)
    report = audit_onnx_bytes(model_bytes)
    assert report.graph_valid is True
    assert report.runtime_session_ok is False
    assert report.status == "UNSUPPORTED"
    assert any("ORT_SESSION_FAILED" in e for e in report.errors)


def test_unsupported_ir_version_fails_both_checker_and_runtime() -> None:
    model_bytes = _build_add_relu_model(ir_version=99, opset=21)
    report = audit_onnx_bytes(model_bytes)
    assert report.graph_valid is False
    assert report.runtime_session_ok is False
    assert report.status == "UNSUPPORTED"
    assert any("ONNX_CHECKER_FAILED" in e for e in report.errors)
    assert any("ORT_SESSION_FAILED" in e for e in report.errors)


def test_runtime_ok_but_numerical_mismatch_fails_distinctly() -> None:
    wrong_bias_model = _build_add_relu_model(ir_version=10, opset=21, bias_val=5.0)
    x = np.array([[-2.0, 0.5, 3.0]], dtype=np.float32)
    expected_for_bias_1 = np.maximum(x + 1.0, 0.0)
    report = audit_onnx_bytes(wrong_bias_model, sample_inputs={"X": x}, expected_outputs={"Y": expected_for_bias_1})
    assert report.graph_valid is True
    assert report.runtime_session_ok is True
    assert report.numerical_ok is False
    assert report.status == "FAIL"
    assert any("NUMERICAL_MISMATCH" in e for e in report.errors)


def test_custom_operator_domain_rejected_by_default_runtime() -> None:
    x_info = helper.make_tensor_value_info("X", TensorProto.FLOAT, [1, 2])
    y_info = helper.make_tensor_value_info("Y", TensorProto.FLOAT, [1, 2])
    node = helper.make_node("CustomScale", ["X"], ["Y"], domain="com.example.custom")
    graph = helper.make_graph([node], "custom_op", [x_info], [y_info])
    model = helper.make_model(
        graph,
        ir_version=10,
        opset_imports=[helper.make_opsetid("", 21), helper.make_opsetid("com.example.custom", 1)],
    )
    report = audit_onnx_bytes(model.SerializeToString())
    assert report.runtime_session_ok is False
    assert report.status == "UNSUPPORTED"
    assert "com.example.custom" in report.opsets


def test_corrupt_protobuf_returns_invalid_input() -> None:
    report = audit_onnx_bytes(b"\xff\x00not-an-onnx-protobuf")
    assert report.status == "INVALID_INPUT"


def test_inference_error_extra_output_partial_evidence_and_external_data_rejection() -> None:
    model_bytes = _build_add_relu_model(ir_version=10, opset=21, bias_val=1.0)
    x_ok = np.array([[-2.0, 0.5, 3.0]], dtype=np.float32)
    expected_y = np.maximum(x_ok + 1.0, 0.0)

    # Bad input rank/name must be caught as structured INFERENCE_FAILED, not uncaught ORT exception
    bad_shape = np.array([1.0, 2.0], dtype=np.float32)
    r_bad_in = audit_onnx_bytes(model_bytes, sample_inputs={"X": bad_shape}, expected_outputs={"Y": expected_y})
    assert r_bad_in.status == "FAIL" and r_bad_in.inference_executed is False
    assert any("INFERENCE_FAILED" in e for e in r_bad_in.errors)

    # Extra expected output names must fail exact coverage check
    r_extra = audit_onnx_bytes(model_bytes, sample_inputs={"X": x_ok}, expected_outputs={"Y": expected_y, "Z_EXTRA": expected_y})
    assert r_extra.status == "FAIL"
    assert any("EXTRA_EXPECTED_OUTPUT" in e for e in r_extra.errors)

    # Supplying only sample_inputs distinguishes INFERENCE_ONLY_NO_EXPECTED from verified PASS
    r_in_only = audit_onnx_bytes(model_bytes, sample_inputs={"X": x_ok})
    assert r_in_only.inference_executed is True and r_in_only.numerical_ok is None
    assert r_in_only.numerical_status == "INFERENCE_ONLY_NO_EXPECTED"

    # Supplying only expected_outputs distinguishes MISSING_SAMPLE_INPUTS
    r_out_only = audit_onnx_bytes(model_bytes, expected_outputs={"Y": expected_y})
    assert r_out_only.status == "FAIL" and r_out_only.numerical_status == "MISSING_SAMPLE_INPUTS"

    # External data tensor must be rejected as UNSUPPORTED
    ext_model = onnx.load_from_string(model_bytes)
    ext_init = ext_model.graph.initializer[0]
    ext_init.data_location = TensorProto.EXTERNAL
    kv = ext_init.external_data.add()
    kv.key, kv.value = "location", "weights.bin"
    r_ext = audit_onnx_bytes(ext_model.SerializeToString())
    assert r_ext.status == "UNSUPPORTED"
    assert any("EXTERNAL_DATA_UNSUPPORTED" in e for e in r_ext.errors)
```
