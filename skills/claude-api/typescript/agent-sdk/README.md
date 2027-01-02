# Agent SDK — TypeScript

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

The Claude Agent SDK provides a higher-level interface for building AI agents with built-in tools, safety features, and agentic capabilities.

Use a disposable project with approved sample data and an isolated configuration. Supply a private display function that escapes control characters and never logs raw content. Enforce a deadline, spending ceiling and permission callbacks outside these excerpts. Treat missing final results as incomplete. Only connect a reviewed MCP server after restricting its tools, credentials and network access to this task.

## Installation

```bash
npm install @anthropic-ai/claude-agent-sdk
```

---

## Quick Start

```typescript
import { query } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: "Explain this codebase",
  options: { maxTurns: 8, tools: ["Read", "Glob", "Grep"], allowedTools: ["Read", "Glob", "Grep"] },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

---

## Built-in Tools

| Tool      | Description                          |
| --------- | ------------------------------------ |
| Read      | Read files in the workspace          |
| Write     | Create new files                     |
| Edit      | Make precise edits to existing files |
| Bash      | Execute shell commands               |
| Glob      | Find files by pattern                |
| Grep      | Search files by content              |
| WebSearch | Search the web for information       |
| WebFetch        | Fetch and analyze web pages          |
| AskUserQuestion | Ask user clarifying questions         |
| Agent           | Spawn subagents                      |

---

## Permission System

```typescript
for await (const message of query({
  prompt: "Refactor the authentication module",
  options: {
    maxTurns: 8,
    tools: ["Read", "Edit", "Write"], allowedTools: ["Read"],
    permissionMode: "default",
  },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

Permission modes:

- `"default"`: Prompt for dangerous operations
- `"plan"`: Planning policy; do not treat it as an OS sandbox or unconditional prohibition on execution
- `"acceptEdits"`: Auto-accept file edits
- `"dontAsk"`: Deny calls needing approval instead of prompting; not blanket permission
- `"bypassPermissions"`: Bypasses ordinary approval checks after deny/ask policy evaluation; avoid for untrusted tasks (requires `allowDangerouslySkipPermissions: true` in options)

---

## MCP (Model Context Protocol) Support

```typescript
for await (const message of query({
  prompt: "Open example.com and describe what you see",
  options: {
    maxTurns: 8,
    tools: [],
    mcpServers: {
      playwright: { command: "/absolute/path/to/reviewed-playwright-mcp", args: [] },
    },
  },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

### In-Process MCP Tools

You can define custom tools that run in-process using `tool()` and `createSdkMcpServer`:

```typescript
import { query, tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";

const myTool = tool("my-tool", "Description", { input: z.string() }, async (args) => {
  return { content: [{ type: "text", text: "result" }] };
});

const server = createSdkMcpServer({ name: "my-server", tools: [myTool] });

// Pass to query
for await (const message of query({
  prompt: "Use my-tool to do something",
  options: { tools: [], maxTurns: 4, mcpServers: { myServer: server } },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

---

## Hooks

```typescript
import { query, type HookCallback } from "@anthropic-ai/claude-agent-sdk";

const logFileChange: HookCallback = async () => {
  console.info("Approved fixture edit completed"); // no untrusted path in logs
  return {};
};

for await (const message of query({
  prompt: "Refactor utils.py to improve readability",
  options: {
    maxTurns: 8,
    tools: ["Read", "Edit", "Write"], allowedTools: ["Read"],
    permissionMode: "default",
    hooks: {
      PostToolUse: [{ matcher: "Edit|Write", hooks: [logFileChange] }],
    },
  },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

Available hook events: `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `Notification`, `UserPromptSubmit`, `SessionStart`, `SessionEnd`, `Stop`, `SubagentStart`, `SubagentStop`, `PreCompact`, `PermissionRequest`, `Setup`, `TeammateIdle`, `TaskCompleted`, `ConfigChange`

---

## Common Options

`query()` takes a top-level `prompt` (string) and an `options` object:

```typescript
query({ prompt: "...", options: { maxTurns: 4, tools: ["Read"] } })
```

| Option                              | Type   | Description                                                                |
| ----------------------------------- | ------ | -------------------------------------------------------------------------- |
| `cwd`                               | string | Working directory for file operations                                      |
| `allowedTools`                      | array  | Tools allowed without confirmation (does not remove other tools; use `tools`/deny rules) (e.g., `["Read", "Glob", "Grep"]`)                |
| `tools`                             | array  | Built-in tools to make available (restricts the default set)               |
| `disallowedTools`                   | array  | Tools to explicitly disallow                                               |
| `permissionMode`                    | string | How to handle permission prompts                                           |
| `allowDangerouslySkipPermissions`   | bool   | Must be `true` to use `permissionMode: "bypassPermissions"`                |
| `mcpServers`                        | object | MCP servers to connect to                                                  |
| `hooks`                             | object | Hooks for customizing behavior                                             |
| `systemPrompt`                      | string | Custom system prompt                                                       |
| `maxTurns`                          | number | Maximum agent turns before stopping                                        |
| `maxBudgetUsd`                      | number | Maximum budget in USD for the query                                        |
| `model`                             | string | Model ID (default: determined by CLI)                                      |
| `agents`                            | object | Subagent definitions (`Record<string, AgentDefinition>`)                   |
| `outputFormat`                      | object | Structured output schema                                                   |
| `thinking`                          | object | Thinking/reasoning control                                                 |
| `betas`                             | array  | Beta features to enable (e.g., `["context-1m-2025-08-07"]`)               |
| `settingSources`                    | array  | Settings to load (e.g., `["project"]`). Default: none (no CLAUDE.md files) |
| `env`                               | object | Environment variables to set for the session                               |

---

## Subagents

```typescript
for await (const message of query({
  prompt: "Use the code-reviewer agent to review this codebase",
  options: {
    maxTurns: 8,
    tools: ["Read", "Glob", "Grep", "Agent"], allowedTools: ["Read", "Glob", "Grep"],
    agents: {
      "code-reviewer": {
        description: "Expert code reviewer for quality and security reviews.",
        prompt: "Analyze code quality and suggest improvements.",
        tools: ["Read", "Glob", "Grep"],
      },
    },
  },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

---

## Message Types

```typescript
for await (const message of query({
  prompt: "Find TODO comments",
  options: { maxTurns: 8, tools: ["Read", "Glob", "Grep"], allowedTools: ["Read", "Glob", "Grep"] },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  } else if (message.type === "system" && message.subtype === "init") {
    const sessionId = message.session_id; // Capture for resuming later
  }
}
```

---

## Best Practices

1. **Restrict available tools** — Use `tools`/deny rules; `allowedTools` grants automatic approval, not exclusivity
2. **Set working directory** — Always specify `cwd` for file operations
3. **Use appropriate permission modes** — Start with `"default"` and only escalate when needed
4. **Handle all message types** — Check for `result` property to get agent output
5. **Limit maxTurns** — Prevent runaway agents with reasonable limits

For every actual run set an approved cwd, explicit tools/deny rules, max turns, cost and time budget, and an approval handler where required. Resume only an existing authorized session with the same scope and restrictions; a missing ID must fail rather than start a new broader session. Do not log untrusted paths or full message objects without sanitization.
