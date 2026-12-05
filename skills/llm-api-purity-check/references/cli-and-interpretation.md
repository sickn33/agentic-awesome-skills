# CLI Reference & JSON Interpretation Guide

Reference for flags, protocol mappings, and structured JSON interpretation in [`yiios/llm-api-purity-check`](https://github.com/yiios/llm-api-purity-check/tree/e15901a8ca4ffed288246b7184896df0890185a5) (pinned source 1.4.0).

## CLI Options Summary

| Option | Description |
| :--- | :--- |
| `--base-url <url>` | Target API base URL (e.g., `https://api.example.com` or `https://api.example.com/v1`). |
| `LLM_API_KEY` | Explicit temporary key scoped to the approved relay. Clear ambient provider keys and apply the network restrictions in the skill. |
| `--model <name>` | Claimed model ID. Common relay affixes (`us.anthropic.`, `-v1:0`, `:thinking`) are normalized automatically. |
| `--protocol <type>` | `openai-chat`, `openai-responses`, or `anthropic` (auto-inferred when omitted; specify `openai-responses` for `/v1/responses` endpoints). |
| `--checks <list>` | Comma-separated subset of `inject,stream,cache,logic,fingerprint,signature,multimodal` (default: `inject,stream,cache,logic,fingerprint`). |
| `--rounds <n>` | Number of 1-355 numerical fingerprint sampling rounds (default: `3`, range `1-5`). |
| `--verify-signature` | Enable optional Anthropic Thinking cryptographic signature roundtrip check (`anthropic` protocol only). |
| `--multimodal` | Enable optional 4-color rotating 64x64 solid PNG vision pass-through check (all 3 protocols). |
| `--json` | Emit structured JSON report to stdout (mutually exclusive with `--markdown`). |
| `--markdown` | Emit secret-redacted Markdown summary card (requires CLI `v1.4.0+`; mutually exclusive with `--json`). |
| `--list-models` | Print the 38 bundled reference models in the offline fingerprint bank (zero network calls). |

## Protocol Mapping Reference

| Client / Wire Format | Recommended `--protocol` |
| :--- | :--- |
| Anthropic Messages (`/v1/messages`) | `anthropic` (auto-inferred for Claude/Opus/Sonnet/Haiku model IDs) |
| OpenAI Responses (`/v1/responses`) | `openai-responses` |
| OpenAI Chat Completions (`/v1/chat/completions`) | `openai-chat` (default) |

## Interpreting JSON Output Without False Positives

### 1. Preflight and Connectivity Errors (`status === "error"`)

Never label transport or configuration errors as fraud:

| `errorKind` | Meaning | Guidance |
| :--- | :--- | :--- |
| `auth_error` | HTTP 401/403 invalid, expired, or unauthorized key | Verify the temporary key and its model/group permissions. |
| `model_not_found` | HTTP 404 or no available channel for model | Check the model ID against `/v1/models` and confirm `--protocol`. |
| `quota_exhausted` | HTTP 402 or insufficient balance | Use a temporary key with small available test credit. |
| `rate_limited` | HTTP 429/529 upstream throttling or overload | Wait 15-60 seconds before retrying. |
| `waf_blocked` | Cloudflare/WAF challenge or redirect | Confirm the API endpoint hostname rather than a web dashboard URL. |
| `bad_request` | HTTP 400/422 invalid request payload | Verify `--protocol` matches the target wire format. |
| `server_error` | HTTP 5xx upstream gateway error | Upstream instability or maintenance. |
| `request_error` / `http_error` | Network timeout, DNS, TLS, or connection failure | Verify `--base-url` reachability and local network settings. |

### 2. Audit Dimensions

- **Upstream Channel Hint (`upstreamChannel`)**: Passive, zero-extra-call hint across 16 upstream channels from safe whitelisted response headers. Informational only (`unknown` never deducts points).
- **Prompt Injection (`results.inject`)**:
  - `zero` (`pass`): Clean across bare, Coding Agent UA + tiny system prompt, and +1 neutral tool probes (accounts for Anthropic's native ~300-token tool preamble).
  - `micro_injection` (`warn`): Mild unexpected input-token overhead.
  - `conditional_injection` / `conditional_tool_injection` (`fail`): Clean on bare calls but injects tokens when Agent UA or tool schemas are present.
  - `heavy_injection` / `tamper_detected` (`fail`): Heavy global injection or `/v1/responses` echoed `instructions` / `tools` tampering.
- **Streaming, Tamper & Output Billing (`results.stream`)**:
  - Reports `ttftMs`, `tps`, `responseModel`, `fakeStreamSuspect`, and `/v1/responses` warnings.
  - If `thinkingExempt === true`, reasoning tokens were exempted; flag inflation only when `billingInflationSuspect === true`.
- **Two-Round Real Prompt Caching (`results.cache`)**:
  - `cacheHitRate >= 0.6` (`pass`): The response reports cache hits. Compare controlled inputs and timing before attributing the result.
  - `0%` (`fail`): No cache hit was reported. Check model eligibility, prefix identity, TTL, and response normalization.
- **Dynamic Anti-Downgrade Logic (`results.logic`)**:
  - Compares `parsed` against `expected` on a randomized two-shape pigeonhole puzzle; `hitTrap === true` indicates the classic skip-step error common on weaker/downgraded models.
- **38-Model 1-355 Numerical Fingerprinting (`results.fingerprint`)**:
  - `matched` (`pass`): Matches claimed model (or its statistically overlapping same-family sibling cluster when `siblingClusterMatched === true`).
  - `not_in_bank` / `low_confidence` (`warn`): Conservative abstention — never treat as proof of substitution.
  - `mismatch` / `family_mismatch` (`fail`): Statistical match to a different reference. Corroborate with independent evidence.
- **Anthropic Thinking Signature Roundtrip (`results.signature`)**:
  - `verified` (`pass`): Intact signature accepted (`200`) and 1-char mutated signature rejected (`400`/`422`).
  - `tampered_accepted` (`fail`): Mutated signature returned `200`, an outcome to compare against an approved reference backend before assigning a cause.
  - `intact_rejected` (`warn`): Intact signature rejected across turns.
  - `skipped` (`info`): Non-Anthropic protocol or no signature returned (zero penalty).
- **4-Color 64x64 Solid PNG Multimodal (`results.multimodal`)**:
  - `pass`: `detectedColor === expectedColor` confirms vision pass-through.
  - `fail`: Wrong color or dropped image attachment.
  - `warn` (`vision_unsupported`): Endpoint explicitly reports no vision support.
