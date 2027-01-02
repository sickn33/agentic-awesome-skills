# Claude API — cURL / Raw HTTP

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

Use these examples when the user needs raw HTTP requests or is working in a language without an official SDK.

## Setup

Use Bash with shell tracing disabled. Supply the key through a secret manager, validate that it is a single header value, and use the Bash builtin to pass it over stdin. Keep request data separate from stdin. Never include the key in command history, process arguments or debug logs. Set your approved model and deadline before use.

```bash
set +x
: "${ANTHROPIC_API_KEY:?Missing secret}"
[[ "$ANTHROPIC_API_KEY" != *$'\r'* && "$ANTHROPIC_API_KEY" != *$'\n'* ]] || exit 1
```

---

## Basic Message Request

```bash
builtin printf 'x-api-key: %s\n' "${ANTHROPIC_API_KEY:?}" |\
  curl -q --fail --silent --show-error --max-time 90 --header @- https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "messages": [
      {"role": "user", "content": "What is the capital of France?"}
    ]
  }'
```

---

## Streaming (SSE)

```bash
builtin printf 'x-api-key: %s\n' "${ANTHROPIC_API_KEY:?}" |\
  curl -q --fail --silent --show-error --max-time 90 --header @- https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "stream": true,
    "messages": [{"role": "user", "content": "Write a haiku"}]
  }'
```

Abbreviated Server-Sent Events follow. Check for stream errors and a final stop reason even on HTTP 200.

```
event: message_start
data: {"type":"message_start","message":{"id":"msg_...","type":"message","role":"assistant","content":[]}}

event: content_block_start
data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hello"}}

event: content_block_stop
data: {"type":"content_block_stop","index":0}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":12}}

event: message_stop
data: {"type":"message_stop"}
```

---

## Tool Use

```bash
builtin printf 'x-api-key: %s\n' "${ANTHROPIC_API_KEY:?}" |\
  curl -q --fail --silent --show-error --max-time 90 --header @- https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "tools": [{
      "name": "get_weather",
      "description": "Get current weather for a location",
      "input_schema": {
        "type": "object",
        "properties": {
          "location": {"type": "string", "description": "City name"}
        },
        "required": ["location"]
      }
    }],
    "messages": [{"role": "user", "content": "What is the weather in Paris?"}]
  }'
```

After a completed tool request, validate each call, obtain authorization and return every result with the original ID and full assistant content. This synthetic single-call exchange shows the resulting shape.

```bash
builtin printf 'x-api-key: %s\n' "${ANTHROPIC_API_KEY:?}" |\
  curl -q --fail --silent --show-error --max-time 90 --header @- https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "tools": [{
      "name": "get_weather",
      "description": "Get current weather for a location",
      "input_schema": {
        "type": "object",
        "properties": {
          "location": {"type": "string", "description": "City name"}
        },
        "required": ["location"]
      }
    }],
    "messages": [
      {"role": "user", "content": "What is the weather in Paris?"},
      {"role": "assistant", "content": [
        {"type": "text", "text": "Let me check the weather."},
        {"type": "tool_use", "id": "toolu_abc123", "name": "get_weather", "input": {"location": "Paris"}}
      ]},
      {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": "toolu_abc123", "content": "72°F and sunny"}
      ]}
    ]
  }'
```

---

## Extended Thinking

> **Thinking:** Verify the selected model and SDK support adaptive/enabled/disabled modes and effort. Do not assume a fixed budget or adaptive option is accepted by every model.

```bash
# Use adaptive thinking only when supported and budgeted
builtin printf 'x-api-key: %s\n' "${ANTHROPIC_API_KEY:?}" |\
  curl -q --fail --silent --show-error --max-time 90 --header @- https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 16000,
    "thinking": {
      "type": "adaptive"
    },
    "output_config": {
      "effort": "high"
    },
    "messages": [{"role": "user", "content": "Solve this step by step..."}]
  }'
```

---

## Required Headers

| Header              | Value              | Description                |
| ------------------- | ------------------ | -------------------------- |
| `Content-Type`      | `application/json` | Required                   |
| `x-api-key`         | Your API key       | Authentication             |
| `anthropic-version` | `2023-06-01`       | API version                |
| `anthropic-beta`    | Beta feature IDs   | Required for beta features |
