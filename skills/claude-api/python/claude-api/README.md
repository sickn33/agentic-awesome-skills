# Claude API — Python

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

## Installation

```bash
pip install anthropic
```

## Client Initialization

```python
import anthropic

# Default (uses ANTHROPIC_API_KEY env var)
client = anthropic.Anthropic()

# Async client
async_client = anthropic.AsyncAnthropic()
```

---

## Basic Message Request

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "What is the capital of France?"}
    ]
)
if response.stop_reason != "end_turn":
    raise RuntimeError("Incomplete response")
text = "".join(b.text for b in response.content if b.type == "text")
```

---

## System Prompts

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    system="You are a helpful coding assistant. Always provide examples in Python.",
    messages=[{"role": "user", "content": "How do I read a JSON file?"}]
)
```

---

## Vision (Images)

### Base64

```python
import base64

with open("image.png", "rb") as f:
    image_data = base64.standard_b64encode(f.read()).decode("utf-8")

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": "image/png",
                    "data": image_data
                }
            },
            {"type": "text", "text": "What's in this image?"}
        ]
    }]
)
```

### URL

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {
                "type": "image",
                "source": {
                    "type": "url",
                    "url": "https://example.com/image.png"
                }
            },
            {"type": "text", "text": "Describe this image"}
        ]
    }]
)
```

---

## Prompt Caching

Cache large context to reduce costs (up to 90% savings).

### Automatic Caching (Recommended)

Use top-level `cache_control` to automatically cache the last cacheable block in the request — no need to annotate individual content blocks:

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    cache_control={"type": "ephemeral"},  # auto-caches the last cacheable block
    system="You are an expert on this large document...",
    messages=[{"role": "user", "content": "Summarize the key points"}]
)
```

### Manual Cache Control

For fine-grained control, add `cache_control` to specific content blocks:

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    system=[{
        "type": "text",
        "text": "You are an expert on this large document...",
        "cache_control": {"type": "ephemeral"}  # default TTL is 5 minutes
    }],
    messages=[{"role": "user", "content": "Summarize the key points"}]
)

# With explicit TTL (time-to-live)
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    system=[{
        "type": "text",
        "text": "You are an expert on this large document...",
        "cache_control": {"type": "ephemeral", "ttl": "1h"}  # 1 hour TTL
    }],
    messages=[{"role": "user", "content": "Summarize the key points"}]
)
```

---

## Extended Thinking

> **Thinking:** Verify the selected model and SDK support adaptive/enabled/disabled modes and effort. Do not assume a fixed budget or adaptive option is accepted by every model.

```python
# Use adaptive thinking only when supported and budgeted
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    thinking={"type": "adaptive"},
    output_config={"effort": "high"},  # low | medium | high | max
    messages=[{"role": "user", "content": "Solve this step by step..."}]
)

# Access thinking and response
for block in response.content:
    if block.type == "thinking":
        continue  # preserve the block privately in history
    elif block.type == "text":
        display_private_result(block.text)
```

---

## Error Handling

```python
import anthropic

try:
    response = client.messages.create(**approved_request)
except anthropic.BadRequestError as e:
    print("Bad request")
except anthropic.AuthenticationError:
    print("Invalid API key")
except anthropic.PermissionDeniedError:
    print("API key lacks required permissions")
except anthropic.NotFoundError:
    print("Invalid model or endpoint")
except anthropic.RateLimitError as e:
    print("Rate limited. Respect the server delay within the deadline.")
except anthropic.APIStatusError as e:
    if e.status_code >= 500:
        print(f"Server error ({e.status_code}). Retry later.")
    else:
        print("API error", e.status_code)
except anthropic.APIConnectionError:
    print("Network error. Check internet connection.")
```

---

## Multi-Turn Conversations

The API is stateless — send the full conversation history each time.

```python
class ConversationManager:
    """Manage multi-turn conversations with the Claude API."""

    def __init__(self, client: anthropic.Anthropic, model: str, system: str = None):
        self.client = client
        self.model = model
        self.system = system
        self.messages = []

    def send(self, user_message: str, **kwargs) -> str:
        """Send a message and get a response."""
        if {"model", "system", "messages"} & kwargs.keys():
            raise ValueError("Reserved conversation parameters cannot be overridden")
        request_messages = [*self.messages, {"role": "user", "content": user_message}]
        response = self.client.messages.create(
            model=self.model,
            **({"system": self.system} if self.system is not None else {}),
            max_tokens=kwargs.pop("max_tokens", 1024),
            messages=request_messages,
            **kwargs
        )
        if response.stop_reason != "end_turn":
            raise RuntimeError("Incomplete/tool response: handle it explicitly before committing history")
        assistant_message = "".join(block.text for block in response.content if block.type == "text")
        self.messages = [*request_messages, {"role": "assistant", "content": response.content}]

        return assistant_message

# Usage
conversation = ConversationManager(
    client=anthropic.Anthropic(),
    model="claude-opus-5-5",
    system="You are a helpful assistant."
)

response1 = conversation.send("My name is Alice.")
response2 = conversation.send("What's my name?")  # Claude remembers "Alice"
```

**Rules:**

- Preserve valid role/content structure; consecutive same-role inputs may be combined by the API
- First message must be `user`

---

### Compaction (long conversations)

> **Version-sensitive compaction example.** Verify the selected model, context limit, trigger and required beta header before enabling server-side history summarization. The API returns a `compaction` block; you must pass it back on subsequent requests — append `response.content`, not just the text.

```python
import anthropic

client = anthropic.Anthropic()
messages = []

def chat(user_message: str) -> str:
    request_messages = [*messages, {"role": "user", "content": user_message}]

    response = client.beta.messages.create(
        betas=["compact-2026-01-12"],
        model="claude-opus-5-5",
        max_tokens=4096,
        messages=request_messages,
        context_management={
            "edits": [{"type": "compact_20260112"}]
        }
    )

    if response.stop_reason != "end_turn":
        raise RuntimeError("Handle incomplete or paused turn before committing history")
    text = "".join(block.text for block in response.content if block.type == "text")
    if not text:
        raise RuntimeError("Expected a text response")
    messages[:] = [*request_messages, {"role": "assistant", "content": response.content}]
    return text

# Compaction triggers automatically when context grows large
print(chat("Help me build a Python web scraper"))
print(chat("Add support for JavaScript-rendered pages"))
print(chat("Now add rate limiting and error handling"))
```

---

## Stop Reasons

The `stop_reason` field in the response indicates why the model stopped generating:

| Value | Meaning |
|-------|---------|
| `end_turn` | Claude finished its response naturally |
| `max_tokens` | Output is truncated; review and adjust within the selected model and budget limits |
| `stop_sequence` | Hit a custom stop sequence |
| `tool_use` | Authorize complete tool calls and return all results together |
| `pause_turn` | Model paused and can be resumed (agentic flows) |
| `refusal` | Claude refused for safety reasons — output may not match your schema |

---

## Cost Optimization Strategies

### 1. Use Prompt Caching for Repeated Context

```python
# Automatic caching (simplest — caches the last cacheable block)
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    cache_control={"type": "ephemeral"},
    messages=[{"role": "user", "content": large_document_text + "\nSummarize the key points."}]
)

# Cache writes can cost extra. Check token thresholds and usage.
# Only hits on reusable prefixes qualify for the cache read rate.
```

### 2. Choose the Right Model

```python
# Compare evaluated models within the approved budget
response = client.messages.create(
    model="claude-opus-5-5",  # verify current pricing for this model
    max_tokens=1024,
    messages=[{"role": "user", "content": "Explain quantum computing"}]
)

# Alternative for throughput evaluation
standard_response = client.messages.create(
    model="claude-sonnet-4-6",  # verify current pricing for this model
    max_tokens=1024,
    messages=[{"role": "user", "content": "Summarize this document"}]
)

# Alternative for a latency-sensitive classification
simple_response = client.messages.create(
    model="claude-haiku-4-5",  # verify current pricing for this model
    max_tokens=256,
    messages=[{"role": "user", "content": "Classify this as positive or negative"}]
)
```

### 3. Use Token Counting Before Requests

```python
count_response = client.messages.count_tokens(
    model="claude-opus-5-5",
    messages=messages,
    system=system
)

input_price_per_million = float(input("Approved current input price per million: "))
if not __import__("math").isfinite(input_price_per_million) or input_price_per_million < 0:
    raise ValueError("Price must be finite and nonnegative")
estimated_input_cost = count_response.input_tokens * input_price_per_million / 1_000_000
print(f"Estimated input cost: ${estimated_input_cost:.4f}")
```

---

## Retry with Exponential Backoff

> **Note:** The Anthropic SDK automatically retries rate limit (429) and server errors (5xx) with exponential backoff. You can configure this with `max_retries` (default: 2). Only implement custom retry logic if you need behavior beyond what the SDK provides.

```python
import time
import random
import anthropic

def call_with_retry(
    client: anthropic.Anthropic,
    max_retries: int = 5,
    base_delay: float = 1.0,
    max_delay: float = 60.0,
    **kwargs
):
    """For replay-safe operations only. max_retries bounds total attempts."""
    if not 1 <= max_retries <= 10 or not 0 < base_delay <= max_delay <= 60:
        raise ValueError("Use bounded positive retry settings")
    client = client.with_options(max_retries=0)  # one retry layer only
    last_exception = None

    for attempt in range(max_retries):
        try:
            return client.messages.create(**kwargs)
        except anthropic.RateLimitError as e:
            if "retry-after" in e.response.headers:
                raise  # caller must honor the server delay within the deadline
            last_exception = e
        except anthropic.APIStatusError as e:
            if e.status_code >= 500:
                last_exception = e
            else:
                raise  # Client errors (4xx except 429) should not be retried

        delay = min(base_delay * (2 ** attempt) + random.uniform(0, 1), max_delay)
        if attempt + 1 < max_retries:
            print(f"Next attempt in {delay:.1f}s")
            time.sleep(delay)

    raise last_exception
```
