# Agent SDK Patterns — TypeScript

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

Use a disposable project with approved sample data and an isolated configuration. Supply a private display function that escapes control characters and never logs raw content. Enforce a deadline, spending ceiling and permission callbacks outside these excerpts. Treat missing final results as incomplete. Only connect a reviewed MCP server after restricting its tools, credentials and network access to this task.

## Basic Agent

```typescript
import { query } from "@anthropic-ai/claude-agent-sdk";

async function main() {
  for await (const message of query({
    prompt: "Explain what this repository does",
    options: {
      maxTurns: 8,
      cwd: "/path/to/project",
      tools: ["Read", "Glob", "Grep"], allowedTools: ["Read", "Glob", "Grep"],
    },
  })) {
    if (message.type === "result") {
      if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
      displayPrivateResult(message.result);
    }
  }
}

main();
```

---

## Hooks

### After Tool Use Hook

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

---

## Subagents

```typescript
import { query } from "@anthropic-ai/claude-agent-sdk";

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

## MCP Server Integration

### Browser Automation (Playwright)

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

---

## Session Resumption

```typescript
import { query } from "@anthropic-ai/claude-agent-sdk";

let sessionId: string | undefined;

// First query: capture the session ID
for await (const message of query({
  prompt: "Read the authentication module",
  options: { tools: ["Read", "Glob"], maxTurns: 8 },
})) {
  if (message.type === "result" && message.subtype === "success" && !message.is_error) {
    sessionId = message.session_id;
  }
}

if (!sessionId) throw new Error("No session ID; refusing a new broader session");
// Resume only the same authorized scope
for await (const message of query({
  prompt: "Now find all places that call it",
  options: { resume: sessionId, tools: ["Read", "Glob"], maxTurns: 8 },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

---

## Custom System Prompt

```typescript
import { query } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: "Review this code",
  options: {
    maxTurns: 8,
    tools: ["Read", "Glob", "Grep"], allowedTools: ["Read", "Glob", "Grep"],
    systemPrompt: `You are a senior code reviewer focused on:
1. Security vulnerabilities
2. Performance issues
3. Code maintainability

Always provide specific line numbers and suggestions for improvement.`,
  },
})) {
  if (message.type === "result") {
    if (message.subtype !== "success" || message.is_error) throw new Error("Agent run did not complete");
    displayPrivateResult(message.result);
  }
}
```

For every actual run set an approved cwd, explicit tools/deny rules, max turns, cost and time budget, and an approval handler where required. Resume only an existing authorized session with the same scope and restrictions; a missing ID must fail rather than start a new broader session. Do not log untrusted paths or full message objects without sanitization.
