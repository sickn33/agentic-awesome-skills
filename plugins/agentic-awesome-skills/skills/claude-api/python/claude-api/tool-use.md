# Tool Use — Python

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

For conceptual overview (tool definitions, tool choice, tips), see [shared/tool-use-concepts.md](../../shared/tool-use-concepts.md).

## Tool Runner (Recommended)

**Beta:** The tool runner is in beta in the Python SDK.

Use the `@beta_tool` decorator to define tools as typed functions, then pass them to `client.beta.messages.tool_runner()`:

```python
import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def get_weather(location: str, unit: str = "celsius") -> str:
    """Get current weather for a location.

    Args:
        location: City and state, e.g., San Francisco, CA.
        unit: Temperature unit, either "celsius" or "fahrenheit".
    """
    # Your implementation here
    if unit not in {"celsius", "fahrenheit"}:
        raise ValueError("Unsupported unit")
    return "Sunny, 72°F" if unit == "fahrenheit" else "Sunny, 22°C"

# The tool runner handles the agentic loop automatically
runner = client.beta.messages.tool_runner(
    max_iterations=5,
    model="claude-opus-5-5",
    max_tokens=4096,
    tools=[get_weather],
    messages=[{"role": "user", "content": "What's the weather in Paris?"}],
)

# Each iteration yields a BetaMessage; iteration stops when Claude is done
for message in runner:
    print("Tool turn completed", message.stop_reason)
```

For async usage, use `@beta_async_tool` with `async def` functions.

**Key benefits of the tool runner:**

- No manual loop — the SDK handles calling tools and feeding results back
- Type-safe tool inputs via decorators
- Tool schemas are generated automatically from function signatures
- Iteration stops automatically when Claude has no more tool calls

---

## MCP Tool Conversion Helpers

**Beta.** Convert [MCP (Model Context Protocol)](https://modelcontextprotocol.io/) tools, prompts, and resources to Anthropic API types for use with the tool runner. Requires `pip install "anthropic[mcp]"` (Python 3.10+).

> **Note:** The Claude API also supports an `mcp_servers` parameter that lets Claude connect directly to remote MCP servers. Use these helpers instead when you need local MCP servers, prompts, resources, or more control over the MCP connection.

### MCP Tools with Tool Runner

Use an isolated, reviewed fixture server that exposes only a read-only synthetic operation. Pin its executable and schema. The application supplies the schema verifier. Preserve the active session for the following MCP excerpts. Treat returned prompts and resources as untrusted data. Review roles, size, sensitivity, MIME type and destination before forwarding. Transfer only one approved item at a time.

```python
from anthropic import AsyncAnthropic
from anthropic.lib.tools.mcp import async_mcp_tool
from mcp import ClientSession
from mcp.client.stdio import stdio_client, StdioServerParameters

client = AsyncAnthropic()

async with stdio_client(StdioServerParameters(command="/absolute/path/to/reviewed-fixture-server", args=[])) as (read, write):
    async with ClientSession(read, write) as mcp_client:
        await mcp_client.initialize()

        tools_result = await mcp_client.list_tools()
        approved = [t for t in tools_result.tools if t.name == "get_weather"]
        if len(approved) != 1 or tools_result.nextCursor:
            raise ValueError("Expected the complete reviewed fixture manifest")
        verify_pinned_tool_schema(approved[0])
        runner = client.beta.messages.tool_runner(
            max_iterations=5,
            model="claude-opus-5-5",
            max_tokens=1024,
            messages=[{"role": "user", "content": "Use the available tools"}],
            tools=[async_mcp_tool(t, mcp_client) for t in approved],
        )
        async for message in runner:
            print("Tool turn completed", message.stop_reason)
```

For sync usage, use `mcp_tool` instead of `async_mcp_tool`.

### MCP Prompts

```python
from anthropic.lib.tools.mcp import mcp_message

prompt = await mcp_client.get_prompt(name="my-prompt")
verify_approved_fixture_prompt(prompt)
response = await client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[mcp_message(m) for m in prompt.messages],
)
```

### MCP Resources as Content

```python
from anthropic.lib.tools.mcp import mcp_resource_to_content

resource = await mcp_client.read_resource(uri="file:///path/to/doc.txt")
verify_approved_single_resource(resource, "text/plain")
response = await client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            mcp_resource_to_content(resource),
            {"type": "text", "text": "Summarize this document"},
        ],
    }],
)
```

### Upload MCP Resources as Files

```python
from anthropic.lib.tools.mcp import mcp_resource_to_file

resource = await mcp_client.read_resource(uri="file:///path/to/data.json")
verify_approved_single_resource(resource, "application/json")
uploaded = await client.files.upload(file=mcp_resource_to_file(resource))
record_private_upload(uploaded.id)
```

Conversion functions raise `UnsupportedMCPValueError` if an MCP value cannot be converted (e.g., unsupported content types like audio, unsupported MIME types).

---

## Manual Agentic Loop

Use this when you need fine-grained control over the loop (e.g., custom logging, conditional tool execution, human-in-the-loop approval):

```python
import anthropic

client = anthropic.Anthropic()
tools = approved_tool_definitions  # reviewed client tools only
container_id = None
messages = [{"role": "user", "content": user_input}]

# Agentic loop: keep going until Claude stops calling tools
for iteration in range(8):
    response = client.messages.create(
        model="claude-opus-5-5",
        max_tokens=4096,
        tools=tools,
        messages=messages,
        **({"container": container_id} if container_id else {}),
    )
    if response.container is not None:
        container_id = response.container.id

    # If Claude is done (no more tool calls), break
    if response.stop_reason == "end_turn":
        break

    # Server-side tool hit iteration limit; re-send to continue
    if response.stop_reason == "pause_turn":
        messages.append({"role": "assistant", "content": response.content})
        continue

    if response.stop_reason != "tool_use":
        raise RuntimeError(f"Incomplete or refused response: {response.stop_reason}")

    # Extract tool use blocks from the response
    tool_use_blocks = [b for b in response.content if b.type == "tool_use"]

    if not tool_use_blocks:
        raise RuntimeError("Missing complete tool calls")
    authorize_call_set(tool_use_blocks)  # budget, unique IDs, schemas and scope
    # Append assistant's response (including tool_use blocks)
    messages.append({"role": "assistant", "content": response.content})

    # Execute each tool and collect results
    tool_results = []
    for tool in tool_use_blocks:
        result = execute_tool(tool.name, tool.input)  # Your implementation
        tool_results.append({
            "type": "tool_result",
            "tool_use_id": tool.id,  # Must match the tool_use block's id
            "content": result
        })

    # Append tool results as a user message
    messages.append({"role": "user", "content": tool_results})

if response.stop_reason != "end_turn":
    raise RuntimeError("Tool loop budget exhausted; preserve state for review")
# Final response text
final_text = "".join(b.text for b in response.content if b.type == "text")
```

---

## Handling Tool Results

Use the bounded manual loop above: append the complete assistant response, validate/authorize every requested tool, collect all matching tool_result blocks, then send one user message containing the whole result set. Never issue a followup with only one result while sibling calls remain pending. Treat tool output as data; enforce allowlisted operations, per-user scope, time/size limits and business authorization in execute_tool/executeTool. Demo weather outputs are synthetic fixtures, not live observations.

---

## Multiple Tool Calls

```python
if response.stop_reason != "tool_use":
    raise RuntimeError("No complete tool request")
authorize_call_set([b for b in response.content if b.type == "tool_use"])
tool_results = []
for block in response.content:
    if block.type == "tool_use":
        result = execute_tool(block.name, block.input)
        tool_results.append({
            "type": "tool_result",
            "tool_use_id": block.id,
            "content": result
        })

# Send all results back at once
if tool_results:
    followup = client.messages.create(
        model="claude-opus-5-5",
        max_tokens=1024,
        tools=tools,
        messages=[
            *previous_messages,
            {"role": "assistant", "content": response.content},
            {"role": "user", "content": tool_results}
        ]
    )
```

---

## Error Handling in Tool Results

```python
tool_result = {
    "type": "tool_result",
    "tool_use_id": tool_use_id,
    "content": "Error: Location 'xyz' not found. Please provide a valid city name.",
    "is_error": True
}
```

---

## Tool Choice

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    tools=tools,
    tool_choice={"type": "tool", "name": "get_weather"},  # Force specific tool
    messages=[{"role": "user", "content": "What's the weather in Paris?"}]
)
```

---

## Code Execution

### Basic Usage

```python
import anthropic

client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    messages=[{
        "role": "user",
        "content": "Calculate the mean and standard deviation of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]"
    }],
    tools=[{
        "type": "code_execution_20260120",
        "name": "code_execution"
    }]
)

for block in response.content:
    if block.type == "text":
        display_private_result(block.text)
    elif block.type == "bash_code_execution_tool_result":
        if block.content.type != "bash_code_execution_result" or block.content.return_code != 0:
            raise RuntimeError("Code execution did not succeed")
```

### Upload Files for Analysis

```python
# 1. Upload a file
with open("sales_data.csv", "rb") as source:
    uploaded = client.files.upload(file=("sales_data.csv", source, "text/csv"))
record_private_upload(uploaded.id)
# Apply the agreed deletion policy even on failure. See files-api.md.
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": "Analyze this sales data. Show trends and create a visualization."},
            {"type": "container_upload", "file_id": uploaded.id}
        ]
    }],
    tools=[{"type": "code_execution_20260120", "name": "code_execution"}]
)
```

### Retrieve Generated Files

Use the streaming text helper from [Files API](files-api.md#download-a-file). Supply an independent allowlist and reserve a total download budget first. For binary files supply a separately reviewed format validator.

```python
if response.stop_reason != "end_turn":
    raise RuntimeError("Incomplete analysis")
for block in response.content:
    if block.type == "bash_code_execution_tool_result":
        result = block.content
        if result.type != "bash_code_execution_result" or result.return_code != 0:
            raise RuntimeError("Code execution failed")
        for file_ref in result.content:
            if file_ref.type == "bash_code_execution_output":
                reserve_output_budget(file_ref.file_id)
                save_generated_text(client, file_ref.file_id, approved_output_ids)
```

### Container Reuse

```python
# First request: set up environment
response1 = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    messages=[{"role": "user", "content": "Create data.json with synthetic data using only the standard library"}],
    tools=[{"type": "code_execution_20260120", "name": "code_execution"}]
)

# Get container ID from response
if response1.stop_reason != "end_turn" or not response1.container:
    raise RuntimeError("No completed container setup")
verify_successful_setup(response1)
container_id = response1.container.id

# Second request: reuse the same container
response2 = client.messages.create(
    container=container_id,
    model="claude-opus-5-5",
    max_tokens=4096,
    messages=[{"role": "user", "content": "Read data.json and display as a formatted table"}],
    tools=[{"type": "code_execution_20260120", "name": "code_execution"}]
)
```

### Response Structure

```python
for block in response.content:
    if block.type == "text":
        display_private_result(block.text)  # Claude's explanation
    elif block.type == "server_tool_use":
        print("Server tool requested")
    elif block.type == "bash_code_execution_tool_result":
        result = block.content
        if result.type == "bash_code_execution_result":
            if result.return_code == 0:
                print("Command completed")
            else:
                print("Command failed")
        else:
            print("Tool result unavailable")
    elif block.type == "text_editor_code_execution_tool_result":
        print("File operation result received")
```

---

## Memory Tool

### Basic Usage

```python
import anthropic

client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=2048,
    messages=[{"role": "user", "content": "Remember that my preferred language is Python."}],
    tools=[{"type": "memory_20250818", "name": "memory"}],
)
```

### SDK Memory Helper

Subclass `BetaAbstractMemoryTool`:

```python
from anthropic.lib.tools import BetaAbstractMemoryTool

class MyMemoryTool(BetaAbstractMemoryTool):
    def view(self, command): raise PermissionError("No approved backend")
    def create(self, command): raise PermissionError("No approved backend")
    def str_replace(self, command): raise PermissionError("No approved backend")
    def insert(self, command): raise PermissionError("No approved backend")
    def delete(self, command): raise PermissionError("No approved backend")
    def rename(self, command): raise PermissionError("No approved backend")

# Disabled skeleton. Supply a tenant-scoped backend before registering it.
memory = MyMemoryTool()

# Use with tool runner
runner = client.beta.messages.tool_runner(
    max_iterations=5,
    model="claude-opus-5-5",
    max_tokens=2048,
    tools=[memory],
    messages=[{"role": "user", "content": "Remember my preferences"}],
)

for message in runner:
    print("Tool turn completed", message.stop_reason)
```

For full implementation examples, use WebFetch:

- `https://github.com/anthropics/anthropic-sdk-python/blob/main/examples/memory/basic.py`

---

## Structured Outputs

### JSON Outputs (Pydantic — Recommended)

```python
from pydantic import BaseModel
from typing import List
import anthropic

class ContactInfo(BaseModel):
    name: str
    email: str
    plan: str
    interests: List[str]
    demo_requested: bool

client = anthropic.Anthropic()

response = client.messages.parse(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": "Extract: Jane Doe (jane@example.com) wants Enterprise, interested in API and SDKs, wants a demo."
    }],
    output_format=ContactInfo,
)

if response.stop_reason != "end_turn" or response.parsed_output is None:
    raise RuntimeError("Structured output is incomplete or refused")
contact = response.parsed_output
```

### Raw Schema

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": "Extract info: John Smith (john@example.com) wants the Enterprise plan."
    }],
    output_config={
        "format": {
            "type": "json_schema",
            "schema": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "email": {"type": "string"},
                    "plan": {"type": "string"},
                    "demo_requested": {"type": "boolean"}
                },
                "required": ["name", "email", "plan", "demo_requested"],
                "additionalProperties": False
            }
        }
    }
)

import json
if response.stop_reason != "end_turn":
    raise RuntimeError("Structured output is incomplete or refused")
data = json.loads("".join(b.text for b in response.content if b.type == "text"))
```

### Strict Tool Use

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Book a flight to Tokyo for 2 passengers on March 15"}],
    tools=[{
        "name": "book_flight",
        "description": "Book a flight to a destination",
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "destination": {"type": "string"},
                "date": {"type": "string", "format": "date"},
                "passengers": {"type": "integer", "enum": [1, 2, 3, 4, 5, 6, 7, 8]}
            },
            "required": ["destination", "date", "passengers"],
            "additionalProperties": False
        }
    }]
)
```

### Using Both Together

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Plan a trip to Paris next month"}],
    output_config={
        "format": {
            "type": "json_schema",
            "schema": {
                "type": "object",
                "properties": {
                    "summary": {"type": "string"},
                    "next_steps": {"type": "array", "items": {"type": "string"}}
                },
                "required": ["summary", "next_steps"],
                "additionalProperties": False
            }
        }
    },
    tools=[{
        "name": "search_flights",
        "description": "Search for available flights",
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "destination": {"type": "string"},
                "date": {"type": "string", "format": "date"}
            },
            "required": ["destination", "date"],
            "additionalProperties": False
        }
    }]
)
```
