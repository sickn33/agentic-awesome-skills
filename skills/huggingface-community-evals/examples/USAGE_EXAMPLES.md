# Usage Examples

Use `inspect_vllm_uv.py` for local GPU inference. The provider-backed script sends prompts externally and may incur charges. Confirm the recipient, data and budget before using it. The bundled LightEval wrapper refuses execution pending compatibility work.

## What this skill does NOT cover

- `model-index`
- `.eval_results`
- community eval publication workflows
- model-card PR creation
- Hugging Face Jobs orchestration

Check model access, package versions and task availability before running any example.

## Setup

```bash
cd skills/huggingface-community-evals
# For a gated model, supply HF_TOKEN through a secret manager.
uv --version
```

For local GPU runs:

```bash
nvidia-smi
```

## inspect-ai examples

### Remote inference with local orchestration

```bash
uv run scripts/inspect_eval_uv.py \
  --model meta-llama/Llama-3.2-1B \
  --task mmlu \
  --limit 10
```

### Local GPU with vLLM

```bash
uv run scripts/inspect_vllm_uv.py \
  --model meta-llama/Llama-3.1-8B-Instruct \
  --task gsm8k \
  --limit 20
```

### Transformers fallback

```bash
uv run scripts/inspect_vllm_uv.py \
  --model microsoft/phi-2 \
  --task mmlu \
  --backend hf \
  --trust-remote-code \
  --limit 20
```

## Remote compute

If local hardware is insufficient, report the constraint. For a requested job on Hugging Face Jobs, use `hugging-face-jobs` to review compute, access, data transfer and cost before submitting anything.
