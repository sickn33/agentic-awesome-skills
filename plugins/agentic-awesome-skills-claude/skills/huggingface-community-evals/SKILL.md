---
description: "Evaluate Hugging Face Hub models with Inspect using local GPU inference or explicitly approved remote providers."
name: huggingface-community-evals
source_repo: huggingface/skills
source_type: official
source: huggingface
date_added: '2026-09-21'
risk: critical
license: Apache-2.0
license_source: "https://github.com/huggingface/skills/blob/abc20ae526d8b4c0e4dff89f904adce28a4a0eb6/LICENSE"
license_attribution: "Adapted for AAS from huggingface/skills (skills/huggingface-community-evals/SKILL.md)."
---
## When to Use
- Use for an existing Inspect task. Select local inference for private prompts and obtain approval before any provider call. Inspect task code and resource requirements before running it.

# Overview

Both Inspect scripts start on your machine. Only the GPU script runs inference locally. The provider script sends prompts to a remote service and may incur charges. The bundled LightEval command stops before evaluation because its arguments require incompatible releases.

It does **not** cover:
- Hugging Face Jobs orchestration
- model-card or `model-index` edits
- README table extraction
- Artificial Analysis imports
- `.eval_results` generation or publishing
- PR creation or community-evals automation

For an explicitly requested remote compute job, see `hugging-face-jobs`. Confirm the environment, permissions and costs separately.

If publication is requested, stop after producing local results; ask for the actual reviewed community-evals checkout. `~/code/community-evals` is not bundled or guaranteed to exist.

> All paths below are relative to the directory containing this `SKILL.md`.

# When To Use Which Script

| Use case | Script |
|---|---|
| Remote inference via a provider with local Inspect orchestration | `scripts/inspect_eval_uv.py` |
| Local GPU eval with `inspect-ai` using `vllm` or Transformers | `scripts/inspect_vllm_uv.py` |
| Extra command patterns | `examples/USAGE_EXAMPLES.md` |

# Prerequisites

The bundled lighteval wrapper is disabled pending a release-specific CLI migration: its generic version range mixes incompatible APIs. Use official documentation for a pinned release instead. Inspect examples also require matching installed provider/task versions. Provider-backed runs send prompts externally and may incur charges; agree on recipient, sample limit and budget first. For reproducibility record dependency/model/dataset revisions and generation settings. Never enable remote model code automatically; review a pinned revision and isolate it. Generated-code tasks need enforced sandbox containment; `local` is not isolation.

- Prefer `uv run` for local execution.
- Set `HF_TOKEN` for gated/private models.
- For local GPU runs, verify GPU access before starting:

```bash
uv --version
printenv HF_TOKEN >/dev/null
nvidia-smi
```

If the expected GPU is unavailable, report the hardware constraint. Do not silently switch to a provider.

# Core Workflow

1. Confirm the model revision, task entry point and permitted data destination. Review the task code before loading it. Avoid generated-code tasks unless a separately verified sandbox is in place.
2. For local inference, choose vLLM or the Transformers backend (`--backend hf`). Check downloads and available memory. For remote inference, obtain approval for the recipient, prompts and spending limit.
3. Start with a positive sample limit, such as `--limit 10`. Check the completed sample count, logs and evaluation results before increasing it.

# Quick Start

## Option A: locally orchestrated Inspect with remote Inference Providers

Best when the model is already supported by Hugging Face Inference Providers and you want the lowest local setup overhead.

```bash
uv run scripts/inspect_eval_uv.py \
  --model meta-llama/Llama-3.2-1B \
  --task mmlu \
  --limit 20
```

Use this path when:
- you have permission to send these samples to the provider
- you do not need direct GPU control
- the task already exists in `inspect-evals`

## Option B: inspect-ai on Local GPU

Best when you need to load the Hub model directly, use `vllm`, or fall back to Transformers for unsupported architectures.

Local GPU:

```bash
uv run scripts/inspect_vllm_uv.py \
  --model meta-llama/Llama-3.2-1B \
  --task gsm8k \
  --limit 20
```

Transformers fallback:

```bash
uv run scripts/inspect_vllm_uv.py \
  --model microsoft/phi-2 \
  --task mmlu \
  --backend hf \
  --limit 20
```

Use the same model revision, dataset and task settings when comparing backends.

# Remote Execution Boundary

Running on a remote job worker requires a separate environment and access review. Keep credentials out of commands and logs. A provider call from a local process also transfers data externally.

# Task Selection

Confirm the task name against the installed Inspect task registry. The examples assume the named tasks are installed and discoverable. These wrappers do not translate LightEval task strings. Keep the task, split and scoring method fixed for comparisons.

# Hardware Guidance

| Model size | Suggested local hardware |
|---|---|
| `< 3B` | consumer GPU / Apple Silicon / small dev GPU |
| `3B - 13B` | stronger local GPU |
| `13B+` | high-memory local GPU or hand off to `hugging-face-jobs` |

For smoke tests, prefer cheaper local runs with `--limit`.

# Troubleshooting

- CUDA or vLLM OOM:
  - lower `--max-connections` to a positive value
  - reduce `--gpu-memory-utilization`
  - switch to a smaller model for the smoke test
  - if necessary, hand off to `hugging-face-jobs`
- Model unsupported by `vllm`:
  - switch to `--backend hf` for `inspect-ai`
- Gated/private repo access fails:
  - verify `HF_TOKEN`
- Custom model code required:
  - Stop if a model requires custom remote code. These wrappers deliberately reject `--trust-remote-code`; use only standard model architectures here. A separate custom-code workflow must pin an immutable model revision, inspect every code file, obtain explicit approval, and run without credentials in filesystem/network isolation.

## Examples

> Check ten samples on my local GPU. Keep prompts on this machine.

Use `scripts/inspect_vllm_uv.py` with `--limit 10` and an installed task. Confirm that the selected backend is local before starting. Report the task, model revision, completed samples and failures. If no compatible backend is available, stop and explain the constraint.

See [usage examples](examples/USAGE_EXAMPLES.md) for separate local and remote commands.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.
