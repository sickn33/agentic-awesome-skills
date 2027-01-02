# Agent SDK Patterns — Python

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

Use a disposable project with approved sample data and an isolated configuration. Supply your own private display functions that escape control characters and never log raw content. An interim preview does not indicate success. Enforce a deadline, spending ceiling and permission callbacks outside these excerpts. Treat missing final results as incomplete. Only connect a reviewed MCP server after restricting its tools, credentials and network access to this task.

## Basic Agent

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    async for message in query(
        prompt="Explain what this repository does",
        options=ClaudeAgentOptions(
            max_turns=8,
            cwd="/path/to/project",
            tools=["Read", "Glob", "Grep"], allowed_tools=["Read", "Glob", "Grep"]
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

---

## Custom Tools

Custom tools require an MCP server. Use `ClaudeSDKClient` for full control, or pass the server to `query()` via `mcp_servers`.

```python
import anyio
from claude_agent_sdk import (
    tool,
    create_sdk_mcp_server,
    ClaudeSDKClient,
    ClaudeAgentOptions,
    AssistantMessage,
    TextBlock,
)

@tool("get_weather", "Get the current weather for a location", {"location": str})
async def get_weather(args):
    location = args["location"]
    return {"content": [{"type": "text", "text": f"The weather in {location} is sunny and 72°F."}]}

server = create_sdk_mcp_server("weather-tools", tools=[get_weather])

async def main():
    options = ClaudeAgentOptions(tools=[], max_turns=4, mcp_servers={"weather": server})
    async with ClaudeSDKClient(options=options) as client:
        await client.query("What's the weather in Paris?")
        async for message in client.receive_response():
            if isinstance(message, AssistantMessage):
                for block in message.content:
                    if isinstance(block, TextBlock):
                        display_private_preview(block.text)

anyio.run(main)
```

---

## Hooks

### After Tool Use Hook

Log file changes after any edit:

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, HookMatcher, ResultMessage

async def log_file_change(input_data, tool_use_id, context):
    print("Approved fixture edit completed")  # no untrusted path in logs
    return {}

async def main():
    async for message in query(
        prompt="Refactor utils.py to improve readability",
        options=ClaudeAgentOptions(
            max_turns=8,
            tools=["Read", "Edit", "Write"], allowed_tools=["Read"],
            permission_mode="default",
            hooks={
                "PostToolUse": [HookMatcher(matcher="Edit|Write", hooks=[log_file_change])]
            }
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

---

## Subagents

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, AgentDefinition, ResultMessage

async def main():
    async for message in query(
        prompt="Use the code-reviewer agent to review this codebase",
        options=ClaudeAgentOptions(
            max_turns=8,
            tools=["Read", "Glob", "Grep", "Agent"], allowed_tools=["Read", "Glob", "Grep"],
            agents={
                "code-reviewer": AgentDefinition(
                    description="Expert code reviewer for quality and security reviews.",
                    prompt="Analyze code quality and suggest improvements.",
                    tools=["Read", "Glob", "Grep"]
                )
            }
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

---

## MCP Server Integration

### Browser Automation (Playwright)

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    async for message in query(
        prompt="Open example.com and describe what you see",
        options=ClaudeAgentOptions(
            max_turns=8,
            tools=[],  # expose only the approved MCP server in an isolated profile
            mcp_servers={
                "playwright": {"command": "/absolute/path/to/reviewed-playwright-mcp", "args": []}
            }
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

### Database Access (PostgreSQL)

```python
import os
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    async for message in query(
        prompt="Summarize order counts from the synthetic fixture by region",
        options=ClaudeAgentOptions(
            max_turns=8,
            tools=[],  # expose only the approved MCP server in an isolated profile
            mcp_servers={
                "postgres": {
                    "command": "/absolute/path/to/reviewed-readonly-postgres-mcp",
                    "args": [],
                    "env": {"DATABASE_URL": os.environ["FIXTURE_READONLY_DATABASE_URL"]}
                }
            }
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

---

## Permission Modes

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    # Restrict the available tools as well as the preapproved subset.
    for mode in ("default", "plan"):
        async for message in query(
            prompt="Describe the planned test changes without editing any files",
            options=ClaudeAgentOptions(
                tools=["Read", "Glob"], allowed_tools=["Read", "Glob"],
                permission_mode=mode, max_turns=4,
            )
        ):
            if isinstance(message, ResultMessage) and message.is_error:
                raise RuntimeError("Planning request failed")

anyio.run(main)
```

---

## Error Recovery

```python
import anyio
from claude_agent_sdk import (
    query,
    ClaudeAgentOptions,
    CLINotFoundError,
    CLIConnectionError,
    ProcessError,
    ResultMessage,
)

async def run_with_recovery():
    try:
        async for message in query(
            prompt="Explain the failing tests using the provided fixture logs",
            options=ClaudeAgentOptions(
                tools=["Read", "Glob"], allowed_tools=["Read", "Glob"],
                max_turns=10
            )
        ):
            if isinstance(message, ResultMessage):
                if message.is_error or message.subtype != "success":
                    raise RuntimeError("Agent run did not complete")
                display_private_result(message.result)
    except CLINotFoundError:
        print("Claude Code CLI not found. Install with: pip install claude-agent-sdk")
    except CLIConnectionError as e:
        print("Connection error")
    except ProcessError as e:
        print("Process error")

anyio.run(run_with_recovery)
```

---

## Session Resumption

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    session_id = None

    # First query: capture the session ID
    async for message in query(
        prompt="Read the authentication module",
        options=ClaudeAgentOptions(tools=["Read", "Glob"], max_turns=8)
    ):
        if isinstance(message, ResultMessage) and not message.is_error and message.subtype == "success":
            session_id = message.session_id

    if not session_id:
        raise RuntimeError("No session ID returned; refusing to start a new session")
    # Resume only the same authorized scope
    async for message in query(
        prompt="Now find all places that call it",  # "it" = auth module
        options=ClaudeAgentOptions(resume=session_id, tools=["Read", "Glob"], max_turns=8)
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

---

## Custom System Prompt

```python
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage

async def main():
    async for message in query(
        prompt="Review this code",
        options=ClaudeAgentOptions(
            max_turns=8,
            tools=["Read", "Glob", "Grep"], allowed_tools=["Read", "Glob", "Grep"],
            system_prompt="""You are a senior code reviewer focused on:
1. Security vulnerabilities
2. Performance issues
3. Code maintainability

Always provide specific line numbers and suggestions for improvement."""
        )
    ):
        if isinstance(message, ResultMessage):
            if message.is_error or message.subtype != "success":
                raise RuntimeError("Agent run did not complete")
            display_private_result(message.result)

anyio.run(main)
```

For every actual run set an approved cwd, explicit tools/deny rules, max turns, cost and time budget, and an approval handler where required. Resume only an existing authorized session with the same scope and restrictions; a missing ID must fail rather than start a new broader session. Do not log untrusted paths or full message objects without sanitization.
