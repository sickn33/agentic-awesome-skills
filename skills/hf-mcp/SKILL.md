---
name: hf-mcp
description: Use Hugging Face Hub via MCP server tools. Search models, datasets, Spaces, papers. Get repo details, fetch documentation, run compute jobs, and use Gradio Spaces as AI tools. Available when connected to the HF MCP server.
risk: critical
source: https://github.com/huggingface/skills/tree/main/hf-mcp/skills/hf-mcp
source_repo: huggingface/skills
source_type: official
date_added: 2026-07-01
license: Apache-2.0
license_source: https://github.com/huggingface/skills/blob/main/LICENSE
---

# Hugging Face MCP Server
## When to Use

Use when the connected Hugging Face MCP server is the intended route for Hub searches or metadata lookups.

<!-- AAS modified the usage guidance on 2026-12-12. -->


Connect AI assistants to the Hugging Face Hub. Setup: https://huggingface.co/settings/mcp

The examples use the [server’s `hf_fs` operations schema](https://github.com/huggingface/hf-mcp-server/blob/1c151482ef21050a01076ca69af51f2269b21003/packages/mcp/src/hf-fs-contract.ts). These are MCP calls in pseudocode. Pass each argument as a separate string. Use the connected server’s advertised tools and input schemas if the profile differs. Replace example IDs with actual results and link to the repositories.

Discover actual tool schemas and account permissions first; named Space tools and job operations are examples, not guaranteed installed functions. Popularity/downloads are discovery signals, not evidence of task quality or safety. Review model/data/code licenses, revision and gated terms before use. Space invocation uploads input to its operator; show destination/payload/retention and obtain authorization for private media or paid compute. Jobs need a bounded runtime/cost, reviewed pinned image/dependency/script inputs, scoped secret references and a cancellation path; status/logs must confirm the actual job. A request to search does not authorize model execution, downloads, jobs or recurring schedules.

## Use Cases & Examples

### Find the Best Model for a Task

```
User: "Find the best model for code generation"

1. hf_fs(operations=[{"cmd":"search","args":["hf://models","code","--tag","text-generation","--sort","trendingScore","--limit","10"]}])
2. hub_repo_details(repo_ids=["owner/model"], repo_type="model")
```

### Compare Models from Different Providers

```
User: "Compare Llama vs Qwen for text generation"

1. hf_fs(operations=[{"cmd":"search","args":["hf://models/meta-llama","--tag","text-generation","--sort","downloads","--limit","5"]}])
2. hf_fs(operations=[{"cmd":"search","args":["hf://models/Qwen","--tag","text-generation","--sort","downloads","--limit","5"]}])
3. hub_repo_details(repo_ids=["meta-llama/Llama-3.2-1B", "Qwen/Qwen3-8B"], repo_type="model")
```

### Find Training Datasets

```
User: "Find datasets for sentiment analysis in English"

1. hf_fs(operations=[{"cmd":"search","args":["hf://datasets","sentiment","--tag","language:en","--tag","task_categories:text-classification","--sort","downloads"]}])
2. hub_repo_details(repo_ids=["owner/dataset"], repo_type="dataset")
```

### Discover AI Tools (MCP Spaces)

```
User: "Find a tool that can remove image backgrounds"

1. hf_fs(operations=[{"cmd":"search","args":["hf://spaces","background removal","--kind","mcp"]}])
2. hub_repo_details(repo_ids=["owner/space"], repo_type="space")
3. Report the matching Space and its input requirements. Stop before uploading anything.
```

### Generate Images

```
User: "Create an image of a robot reading a book"

1. hf_fs(operations=[{"cmd":"search","args":["hf://spaces","text-to-image","--kind","mcp"]}])
2. Inspect the selected Space and its live input schema. Confirm destination and cost.
3. Invoke the approved tool with the requested prompt only after authorization.
```

### Research a Topic

```
User: "What are the latest papers on RLHF?"

1. hf_fs(operations=[{"cmd":"search","args":["hf://papers","reinforcement learning from human feedback","--limit","10"]}])
2. Check publication dates and relevance before claiming recency. Read a selected paper with
   hf_fs(operations=[{"cmd":"cat","args":["hf://papers/ARXIV_ID/paper.md"]}])
```

### Learn How to Use a Library

```
User: "How do I fine-tune with LoRA using PEFT?"

1. hf_fs(operations=[{"cmd":"search","args":["hf://docs","PEFT LoRA fine-tuning"]}])
2. Use hf_fs with cmd="cat" on a returned documentation URI.
```

### Run a Quick GPU Job

```
User: "Run this Python script on a GPU"

hf_jobs(operation="uv", args={
  "script": "# /// script\n# dependencies = [\"torch\"]\n# ///\nimport torch\nprint(torch.cuda.is_available())",
  "flavor": "t4-small"
})
```

### Train a Model on Cloud GPU

```
User: "Run my training script on an A10G"

hf_jobs(operation="run", args={
  "image": "pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime",
  "command": ["/bin/sh", "-lc", "pip install transformers trl && python train.py"],
  "flavor": "a10g-small",
  "secrets": {"HF_TOKEN": "$HF_TOKEN"}
})
```

### Check Job Status

```
User: "What's happening with my training job?"

1. hf_jobs(operation="ps")
2. hf_jobs(operation="logs", args={"job_id": "job-xxxxx"})
```

### Explore What's Trending

```
User: "What models are trending right now?"

hf_fs(operations=[{"cmd":"ls","args":["hf://models/trending","--limit","20"]}])
```

### Get Model Card Details

```
User: "Tell me about Mistral-7B"

hf_fs(operations=[{"cmd":"cat","args":["hf://models/mistralai/Mistral-7B-v0.1/README.md"]}])
```

### Find Quantized Models

```
User: "Find GGUF versions of Llama 3"

hf_fs(operations=[{"cmd":"search","args":["hf://models","Llama","--tag","gguf","--sort","downloads","--limit","10"]}])
Check the card and file list for Llama 3 lineage and the desired quantization.
```

### Use a Gradio Space as a Tool

```
User: "Transcribe this audio file"

1. hf_fs(operations=[{"cmd":"search","args":["hf://spaces","speech to text transcription","--kind","mcp"]}])
2. Inspect the selected Space’s live schema and operator. Confirm that the audio may be shared.
3. Use the returned tool and parameters only after approval. Verify the transcript.
```

### Schedule Recurring Jobs

```
User: "Run this data sync every day at midnight"

hf_jobs(operation="scheduled uv", args={
  "script": "...",
  "cron": "0 0 * * *",
  "flavor": "cpu-basic"
})
```

## Tool Selection Guide

| Goal | Tool |
|------|------|
| Find models | `hf_fs` search on `hf://models` |
| Find datasets | `hf_fs` search on `hf://datasets` |
| Find Spaces/apps | `hf_fs` search on `hf://spaces` with `--kind mcp` for MCP Spaces |
| Find papers | `hf_fs` search on `hf://papers` |
| Get repo metadata or a README | `hub_repo_details` for metadata, `hf_fs` cat for files |
| Learn library usage | `hf_fs` search on `hf://docs` and cat the matching page |
| Run code on GPU/CPU | `hf_jobs` |
| Use Gradio apps as tools | `dynamic_space` |
| Generate images | A connected, approved image Space with a verified schema |
| Check auth | Inspect the account and scopes exposed by the connected server |

## Tips

- Use `ls` on `hf://models/trending` for a trending list and `--sort downloads` on a model search for popularity. Evaluate task fit separately.
- Scope a search to `hf://datasets/OWNER` to restrict the publisher. Use `find` inside a known repository to locate files.
- Use scoped secret references for jobs that require private access. Never put a raw token into a tool call.

## Limitations

- Use this skill only when the task clearly matches its upstream product or API scope.
- Verify commands, API behavior, pricing, quotas, credentials, and deployment effects against current official documentation before making changes.
- Do not treat generated examples as a substitute for environment-specific tests, security review, or user approval for destructive or costly actions.
