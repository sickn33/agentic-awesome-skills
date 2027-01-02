---
name: yolf
description: "Set up, verify, and use YOLF for training-free adaptive small-object detection on high-resolution, aerial, satellite, and surveillance imagery."
category: development
risk: safe
source: https://github.com/auraflaa/yolf/tree/40f74a5d7038175ce7a174d6542d6eddfd8918a3
source_repo: auraflaa/yolf
source_type: community
license: Apache-2.0
license_source: https://github.com/auraflaa/yolf/blob/40f74a5d7038175ce7a174d6542d6eddfd8918a3/LICENSE
date_added: "2026-12-16"
author: auraflaa
tags: [computer-vision, object-detection, yolo, adaptive-inference, tiling]
---

# YOLF

YOLF (You Only Look Focused) is a training-free adaptive inference layer for high-resolution object detection. It wraps an existing frozen detector checkpoint and changes **where** and **at what resolution** the detector runs: global discovery, a coverage grid, targeted zoom crops, and global fusion. Instructions only (no helper scripts).

## When to Use

- Use for high-resolution / small-object object detection on aerial, satellite, surveillance, or similarly dense imagery; if a single detector pass already sees the objects (e.g., long side ~2x detector input), plain inference is cheaper.
- Use when wrapping an existing frozen checkpoint with training-free adaptive inference through the `yolf` CLI, Python API, or REST server, including supported edge runtimes.
- Do not use for YOLO training, generic non-YOLF inference, YOLF repo development, or reproducing paper benchmarks without the benchmark protocol.

## Operating rules

- **Never invent a checkpoint.** `--model` is required. Ask if unspecified (local path, Ultralytics name, ONNX/OpenVINO/TensorRT/RKNN/TFLite/NCNN artifact, `torchvision:`, `rfdetr:`, `roboflow:`, `mmdet:`, `detectron2:`, or Hugging Face ID).
- **Ask before heavy/irreversible actions:** installing CUDA/ROCm/XPU PyTorch, downloading multi-GB weights, exposing a server beyond `127.0.0.1`, or running `yolf update --yes`.
- **Prefer machine-readable output:** use `--json --quiet` (JSON on stdout, logs on stderr).
- **Verify before declaring success:** exit code `0` is not enough; check `total_detections`, `telemetry`, or output file existence/size.
- **Fall back to CPU before giving up:** retry with `--device cpu` if an accelerator fails.
- **Do not fabricate benchmark numbers:** report exact checkpoint, variant, device, image, command, and measured output. Keep `paper_campaign`, `campaign_v3`, `campaign`, `benchmark`, and `reproduce_v3` out of normal inference.
- **Use YOLF for high-res / small-object imagery:** if a single detector pass already sees the objects (e.g., long side ~2x detector input), plain inference is cheaper.
- **Protect data:** use authorized images and trusted, verified checkpoints only. Prefer synthetic test images. Confirm any network retrieval or external provider before use. Redact keys, private paths, image identifiers and signed URLs throughout reports, including commands.

## Fast path & CLI discovery

```bash
yolf version
yolf env --json
yolf predict image.jpg --model checkpoint.pt --device cpu --json --quiet
```

The installed binary is the source of truth:
- `yolf --help` · `yolf help <quickstart|detect|serve|runtime|update|troubleshooting|all>`
- `yolf predict --help` · `yolf serve --help` · `yolf env --help` · `yolf update --help`
- `yolf docs <topic> --url`

## Setup

### 1. Preflight
```bash
python --version
python -c "import sys; print(sys.executable)"
yolf --version || python -m yolf --version
yolf env --json
python -m pip check
```
If `yolf` is missing on `PATH` but `python -m yolf` works, use `python -m yolf`.

### 2. Install the smallest extra that fits

| Goal | Command |
|---|---|
| CLI diagnostics & config only | `pip install yolf` |
| CLI inference & Python API | `pip install "yolf[detect]"` |
| REST server | `pip install "yolf[detect,server]"` |
| Intel OpenVINO CPU/GPU | `pip install "yolf[detect,openvino]"` |
| ONNX Runtime / DirectML / HF / Bench | `pip install "yolf[detect,onnx]"` (or `directml`, `hf`, `bench`) |
| Local checkout | `pip install -e ".[detect,server]"` |

There is no `yolf[cuda]`, `yolf[rocm]`, or `yolf[xpu]`; install the matching PyTorch build first, then `pip install "yolf[detect]"`. On Windows PowerShell, quote extras: `py -3.11 -m pip install "yolf[detect]"`.

### 3. Smoke test
```bash
yolf predict path/to/image.jpg --model path/to/checkpoint.pt --device cpu --json --quiet
```
Confirm stdout parses as one JSON object with `total_detections`, `telemetry`, and `artifacts` (and non-empty `--output` file if requested).

## Models

`--model` (or `YOLF_MODEL`; resolved against `YOLF_WEIGHTS_DIR`) accepts:

| Model form | Example | Notes |
|---|---|---|
| Ultralytics | `yolo26s.pt`, `./weights/custom.pt` | Names may download on first use |
| ONNX / TensorRT | `model.onnx`, `model.engine` | `--backend onnxruntime` or `tensorrt --device cuda` |
| OpenVINO IR | `model_openvino_model/` | `--device intel:cpu` or `intel:gpu` |
| Edge (RKNN / TFLite / NCNN) | `model.rknn`, `model.tflite`, `model_ncnn_model/` | `--backend rknn\|tflite\|edgetpu\|ncnn` (preview) |
| Ecosystem adapters | `rfdetr:base`, `roboflow:<id>`, `mmdet:<cfg>::<ckpt>`, `detectron2:<cfg>::<ckpt>` | Requires respective package |
| Torchvision / Hugging Face | `torchvision:fasterrcnn_resnet50_fpn`, `facebook/detr-resnet-50` | HF requires `yolf[detect,hf]` |
| Custom detector | Python object instance | Python API only |

Env vars: `YOLF_MODEL`, `YOLF_DEVICE`, `YOLF_VARIANT`, `YOLF_BACKEND`, `YOLF_PROVIDER` (explicit flags win).

## CLI inference

`source` accepts a local path, `http(s)://` URL, or data URI (JPEG, PNG, BMP, TIFF, WebP).

```bash
yolf predict image.jpg --model yolo26s.pt --device cpu --output output.jpg
yolf predict image.jpg --model yolo26s.pt --variant s --device cpu --json --quiet
```

Key flags: `--variant base|a|s`, `--device`, `--backend`, `--provider`, `--output PATH`, `--json`, `--quiet`, `--preset default|fast`, `--confidence FLOAT`, `--grid-size INT`, `--max-targets INT`, `--no-zoom`, `--diagnostics`, `--debug`.
Exit codes: `0` success, `1` runtime error, `2` config/CLI error, `130` interrupt.

**Telemetry (`--json`):** `total_detections`, `telemetry.small_object_ratio` (<32² px fraction), `telemetry.tiles_evaluated`, `telemetry.zoom_crops`, `telemetry.mean_confidence`, `telemetry.latency_ms`, `telemetry.coverage_ratio`.

## Python API

```python
from yolf import YOLF, YOLFA, YOLFS, detect

detector = YOLF(model="yolo26s.pt", device="cpu", variant="base")
result = detector.predict("image.jpg", confidence=0.3, max_targets=4)

result.save("annotated.jpg")
records, coco, df = result.to_dict(), result.to_coco(), result.to_pandas()
```
Reuse one `YOLF`/`YOLFA`/`YOLFS` instance across a batch (`detect(...)` reloads the model every call). Useful members: `predict`, `get_config()`, `get_analytics()`, `reset_analytics()`, `metadata`.

## Server & Docker

```bash
# Only after confirming the installed server reads YOLF_SERVER_API_KEY directly.
: "${YOLF_SERVER_API_KEY:?Configure the server secret privately}"
yolf serve --model yolo26s.pt --host 127.0.0.1 --port 5000 --variant base --device cpu
```
- Defaults to `127.0.0.1`. Bind `0.0.0.0` only when explicitly requested, require authentication via a supported private secret source, and put remote deployments behind TLS/reverse proxy.
- Local paths (`--allow-local-paths`, `--input-dir`) and remote URLs (`--allow-remote-images`, `--allowed-hosts`) are disabled by default. Keep `--max-upload-bytes`, `--max-image-pixels`, and `--rate-limit` enabled.
- Endpoints: `GET /`, `GET /health`, `GET /info`, `GET /metrics` (Prometheus), `POST /predict` (`_yolf`, `_yolf_a`, `_yolf_s`).
- If authentication requires passing a secret on the command line, skip server mode. Verify unauthenticated requests are rejected before sending images.
- Multipart test with synthetic data and a private curl configuration containing the authorization header: `curl -sS -X POST http://127.0.0.1:5000/predict --config "$PRIVATE_CURL_CONFIG" -F "file=@image.jpg"` (use `curl.exe` on Windows).
- Official images (`v1.0.7`): `priyangshuxmukherjee/yolf:1.0.7` (or `ghcr.io/auraflaa/yolf:1.0.7`) with `cpu`/`latest`, `gpu-1.0.7`, `openvino-1.0.7`, `xpu-1.0.7`.

## Compare against one pass

On the same labeled images, compare plain inference with tiled inference at the same confidence, detector size and detection limit. Check small-object recall, `tiles_evaluated`, `zoom_crops` and `latency_ms`. Keep the simpler route if zooming adds latency without a measurable gain. Without labels, report observations separately from recall.

For a latency constraint, lower `max_targets` first, then test with zoom disabled. Change one setting per run. For duplicate detections at tile boundaries, inspect `global_nms_threshold` and `grid_edge_drop`. The detector’s `iou_threshold` applies inside each patch.

## Variants & tuning

| Variant | Class | Best for |
|---|---|---|
| `base` | `YOLF` | Mixed object scales (default) |
| `a` | `YOLFA` | Crowded scenes where small targets are priority |
| `s` | `YOLFS` | Dense aerial, satellite, maritime small-object domains |

Resolution order: explicit flag/arg -> preset -> variant defaults -> YAML.
Defaults: `confidence=0.25`, `iou_threshold=0.4`, `base_pass_conf=0.05`, `base_pass_iou=0.25`, `global_nms_threshold=0.4`, `grid_size=640`, `target_tile_size=320`, `overlap=0.2` (base) / `0.0` (A/S), `max_targets=6`, `enable_zoom=true`.
Tune in order: `1. confidence` -> `2. max_targets / enable_zoom` -> `3. grid_size` -> `4. overlap` -> `5. global_nms_threshold` -> `6. base_pass_conf`.

## Hardware & backends

Run `yolf env --json` first; omit `--device` for auto-selection or fall back to `--device cpu`.
- **Supported:** CPU (`cpu`), Intel OpenVINO (`intel:cpu`, `intel:gpu`), Intel XPU (`xpu`), NVIDIA CUDA (`cuda`), ONNX Runtime (`--backend onnxruntime`), TensorRT (`--backend tensorrt --device cuda`).
- **Preview:** AMD ROCm (`rocm`/`hip`), Apple MPS (`mps`), Windows DirectML (`dml`), Core ML (`coreml`), Qualcomm QNN (`qnn`), Rockchip RKNN (`rknn`), LiteRT/TFLite (`tflite`/`edgetpu`), NCNN (`ncnn`), and header-only C micro-YOLF (`embedded/yolf_micro.h`).

## Troubleshooting

| Symptom | Action |
|---|---|
| `MissingDependencyError` | Install `pip install "yolf[detect]"` (or `"yolf[detect,server]"`) |
| `MODEL_REQUIRED` / `ModelNotFoundError` | Pass `--model` or `YOLF_MODEL`; verify path/URL |
| `HardwareDeviceError` | Run `yolf env --json`; retry `--device cpu` |
| CUDA OOM | Smaller checkpoint, lower `grid_size` or `max_targets`, or CPU/ONNX |
| JSON parse error | Use `--json --quiet` |
| `yolf update` in checkout | Use `git pull` and `pip install -e ".[detect]"` |
| `TILE_BUDGET_TOO_SMALL` / `UNKNOWN_PRESET` | Raise `--max-patch` or use `default`/`fast` |
| `PAYLOAD_TOO_LARGE` / `RATE_LIMIT_EXCEEDED` | Shrink image or adjust `--max-upload-bytes` / `--rate-limit` |

## Verification & report

Confirm: `yolf version`, `yolf env --json`, exit `0`, valid `--json` output with `total_detections`, non-empty `--output` (if used), and exact checkpoint/variant/device/image in the report.

```text
YOLF run
- Package: yolf <version>
- Checkpoint: <path or model id>
- Variant: base|a|s
- Device/backend/provider: <device> / <backend> / <provider>
- Image: <path or URL>
- Command: <exact command>
- Result: <N> detections; latency <ms>; tiles <n>; zooms <n>
- Artifact: <output path, if any>
- Caveats: <GPU fallback, CPU-only, preview runtime, no labeled evaluation, etc.>
```

## Limitations

- Instructions only: no helper scripts, bundled checkpoints, or persistent service are included. `--model` is required, and named checkpoints may download on first use.
- Training-free inference only: YOLF wraps an existing detector checkpoint and does not train or fine-tune models.
- Accelerator and edge backends (ROCm, MPS, DirectML, Core ML, QNN, RKNN, TFLite/EdgeTPU, NCNN, and header-only C micro-YOLF) are preview; retry `--device cpu` when an accelerator fails.
- The REST server defaults to `127.0.0.1`, disables local paths and remote URLs by default, and requires API key authentication with TLS/reverse proxy for remote deployments.
- No benchmark numbers are fabricated or reproduced; report the exact checkpoint, variant, device, image, command, and measured output, and keep `paper_campaign`, `campaign_v3`, `campaign`, `benchmark`, and `reproduce_v3` out of normal inference.
- Flags, extras, and telemetry fields depend on the installed YOLF version; treat `yolf --help` and the upstream docs as the source of truth.

## Boundaries & official links

Do not use for YOLO training, generic non-YOLF inference, YOLF repo development, or reproducing paper benchmarks without the benchmark protocol.
- Repo: https://github.com/auraflaa/yolf
- Docs: https://auraflaa.github.io/yolf/ (CLI `/cli/`, API `/api/`, Variants `/variants/`, Hyperparameters `/hyperparameters/`, Benchmarks `/benchmarks/`, YOLF vs. SAHI `/guide/yolf-vs-sahi/`, Troubleshooting `/troubleshooting/`)
- Launch Film: https://www.youtube.com/watch?v=V5PcCd1wqD8
- Colab Quickstart: https://colab.research.google.com/github/auraflaa/yolf/blob/main/notebooks/yolf_quickstart.ipynb
- Kaggle Quickstart: https://www.kaggle.com/code/priyangshumukherjee/yolf-quickstart-adaptive-small-object-detection
- Preprint: https://arxiv.org/abs/2612.08125
