# Tool Use — TypeScript

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

For conceptual overview (tool definitions, tool choice, tips), see [shared/tool-use-concepts.md](../../shared/tool-use-concepts.md).

## Tool Runner (Recommended)

**Beta:** The tool runner is in beta in the TypeScript SDK.

Use `betaZodTool` with Zod schemas to define tools with a `run` function, then pass them to `client.beta.messages.toolRunner()`:

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const client = new Anthropic();

const getWeather = betaZodTool({
  name: "get_weather",
  description: "Get current weather for a location",
  inputSchema: z.object({
    location: z.string().describe("City and state, e.g., San Francisco, CA"),
    unit: z.enum(["celsius", "fahrenheit"]).optional(),
  }),
  run: async (input) => {
    // Your implementation here
    return input.unit === "fahrenheit" ? "Sunny, 72°F" : "Sunny, 22°C";
  },
});

// The tool runner handles the agentic loop and returns the final message
const finalMessage = await client.beta.messages.toolRunner({
  max_iterations: 5,
  model: "claude-opus-5-5",
  max_tokens: 4096,
  tools: [getWeather],
  messages: [{ role: "user", content: "What's the weather in Paris?" }],
});

if (finalMessage.stop_reason !== "end_turn") throw new Error("Incomplete tool run");
```

**Key benefits of the tool runner:**

- No manual loop — the SDK handles calling tools and feeding results back
- Type-safe tool inputs via Zod schemas
- Tool schemas are generated automatically from Zod definitions
- Iteration stops automatically when Claude has no more tool calls

---

## Manual Agentic Loop

Use this when you need fine-grained control (custom logging, conditional tool execution, streaming individual iterations, human-in-the-loop approval):

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const tools: Anthropic.Tool[] = approvedToolDefinitions;
let containerId: string | undefined; // Your tool definitions
let messages: Anthropic.MessageParam[] = [{ role: "user", content: userInput }];

let completed = false;
for (let iteration = 0; iteration < 8; iteration++) {
  const response = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4096,
    tools: tools,
    messages: messages,
    container: containerId,
  });
  containerId = response.container?.id ?? containerId;

  if (response.stop_reason === "end_turn") { completed = true; break; }

  // Server-side tool hit iteration limit; re-send to continue
  if (response.stop_reason === "pause_turn") {
    messages.push({ role: "assistant", content: response.content });
    continue;
  }

  if (response.stop_reason !== "tool_use") throw new Error("Incomplete or refused response");
  const toolUseBlocks = response.content.filter(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
  );

  messages.push({ role: "assistant", content: response.content });

  if (!toolUseBlocks.length) throw new Error("Missing complete tool calls");
  await authorizeCallSet(toolUseBlocks); // budget, unique IDs, schemas and scope
  const toolResults: Anthropic.ToolResultBlockParam[] = [];
  for (const tool of toolUseBlocks) {
    const result = await executeTool(tool.name, tool.input);
    toolResults.push({
      type: "tool_result",
      tool_use_id: tool.id,
      content: result,
    });
  }

  messages.push({ role: "user", content: toolResults });
}
if (!completed) throw new Error("Tool loop budget exhausted; preserve state for review");
```

### Streaming Manual Loop

Use `client.messages.stream()` + `finalMessage()` instead of `.create()` when you need streaming within a manual loop. Text deltas are streamed on each iteration; `finalMessage()` collects the complete `Message` so you can inspect `stop_reason` and extract tool-use blocks:

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const tools: Anthropic.Tool[] = approvedToolDefinitions;
let containerId: string | undefined;
let messages: Anthropic.MessageParam[] = [{ role: "user", content: userInput }];

let completed = false;
for (let iteration = 0; iteration < 8; iteration++) {
  const stream = client.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 4096,
    tools,
    messages,
    container: containerId,
  });

  // Stream text deltas on each iteration
  stream.on("text", (delta) => {
    process.stdout.write(delta);
  });

  // finalMessage() resolves with the complete Message — no need to
  // manually wire up .on("message") / .on("error") / .on("abort")
  const message = await stream.finalMessage();
  containerId = message.container?.id ?? containerId;

  if (message.stop_reason === "end_turn") { completed = true; break; }

  // Server-side tool hit iteration limit; re-send to continue
  if (message.stop_reason === "pause_turn") {
    messages.push({ role: "assistant", content: message.content });
    continue;
  }

  if (message.stop_reason !== "tool_use") throw new Error("Incomplete or refused response");
  const toolUseBlocks = message.content.filter(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
  );

  messages.push({ role: "assistant", content: message.content });

  if (!toolUseBlocks.length) throw new Error("Missing complete tool calls");
  await authorizeCallSet(toolUseBlocks); // budget, unique IDs, schemas and scope
  const toolResults: Anthropic.ToolResultBlockParam[] = [];
  for (const tool of toolUseBlocks) {
    const result = await executeTool(tool.name, tool.input);
    toolResults.push({
      type: "tool_result",
      tool_use_id: tool.id,
      content: result,
    });
  }

  messages.push({ role: "user", content: toolResults });
}
if (!completed) throw new Error("Tool loop budget exhausted; preserve state for review");
```

> **Important:** Don't wrap `.on()` events in `new Promise()` to collect the final message — use `stream.finalMessage()` instead. The SDK handles all error/abort/completion states internally.

> **Error handling in the loop:** Use the SDK's typed exceptions (e.g., `Anthropic.RateLimitError`, `Anthropic.APIError`) — see [Error Handling](./README.md#error-handling) for examples. Don't check error messages with string matching.

> **SDK types:** Use `Anthropic.MessageParam`, `Anthropic.Tool`, `Anthropic.ToolUseBlock`, `Anthropic.ToolResultBlockParam`, `Anthropic.Message`, etc. for all API-related data structures. Don't redefine equivalent interfaces.

---

## Handling Tool Results

Use the bounded manual loop above: append the complete assistant response, validate/authorize every requested tool, collect all matching tool_result blocks, then send one user message containing the whole result set. Never issue a followup with only one result while sibling calls remain pending. Treat tool output as data; enforce allowlisted operations, per-user scope, time/size limits and business authorization in execute_tool/executeTool. Demo weather outputs are synthetic fixtures, not live observations.

---

## Tool Choice

```typescript
const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 1024,
  tools: tools,
  tool_choice: { type: "tool", name: "get_weather" },
  messages: [{ role: "user", content: "What's the weather in Paris?" }],
});
```

---

## Code Execution

### Basic Usage

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 4096,
  messages: [
    {
      role: "user",
      content:
        "Calculate the mean and standard deviation of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]",
    },
  ],
  tools: [{ type: "code_execution_20260120", name: "code_execution" }],
});
```

### Upload Files for Analysis

```typescript
import Anthropic, { toFile } from "@anthropic-ai/sdk";
import { createReadStream } from "fs";

const client = new Anthropic();

// 1. Upload a file
const uploaded = await client.files.upload({
  file: await toFile(createReadStream("sales_data.csv"), undefined, {
    type: "text/csv",
  }),

});

// 2. Pass to code execution
await recordPrivateUpload(uploaded.id); // apply retention policy even on failure
const response = await client.messages.create(
  {
    model: "claude-opus-5-5",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this sales data. Show trends and create a visualization.",
          },
          { type: "container_upload", file_id: uploaded.id },
        ],
      },
    ],
    tools: [{ type: "code_execution_20260120", name: "code_execution" }],
  },
);
```

### Retrieve Generated Files

Use the streaming text helper from [Files API](files-api.md#download-a-file). Supply an independent allowlist and reserve a total download budget first. For binary files supply a separately reviewed format validator.

```typescript
if (response.stop_reason !== "end_turn") throw new Error("Incomplete analysis");
for (const block of response.content) {
  if (block.type !== "bash_code_execution_tool_result") continue;
  const result = block.content;
  if (result.type !== "bash_code_execution_result" || result.return_code !== 0)
    throw new Error("Code execution failed");
  for (const fileRef of result.content) {
    if (fileRef.type !== "bash_code_execution_output") continue;
    await reserveOutputBudget(fileRef.file_id);
    await saveGeneratedText(client, fileRef.file_id, approvedOutputIds);
  }
}
```

### Container Reuse

```typescript
// First request: set up environment
const response1 = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 4096,
  messages: [
    {
      role: "user",
      content: "Create data.json with synthetic data using only the standard library",
    },
  ],
  tools: [{ type: "code_execution_20260120", name: "code_execution" }],
});

// Reuse container
if (response1.stop_reason !== "end_turn" || !response1.container)
  throw new Error("No completed container setup");
await verifySuccessfulSetup(response1);
const containerId = response1.container.id;

const response2 = await client.messages.create({
  container: containerId,
  model: "claude-opus-5-5",
  max_tokens: 4096,
  messages: [
    {
      role: "user",
      content: "Read data.json and display as a formatted table",
    },
  ],
  tools: [{ type: "code_execution_20260120", name: "code_execution" }],
});
```

---

## Memory Tool

### Basic Usage

```typescript
const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 2048,
  messages: [
    {
      role: "user",
      content: "Remember that my preferred language is TypeScript.",
    },
  ],
  tools: [{ type: "memory_20250818", name: "memory" }],
});
```

### SDK Memory Helper

Use `betaMemoryTool` with a `MemoryToolHandlers` implementation:

```typescript
import {
  betaMemoryTool,
  type MemoryToolHandlers,
} from "@anthropic-ai/sdk/helpers/beta/memory";

// Disabled skeleton. Supply a tenant-scoped backend before registering it.
const handlers: MemoryToolHandlers = {
  async view(command) { throw new Error("No approved backend"); },
  async create(command) { throw new Error("No approved backend"); },
  async str_replace(command) { throw new Error("No approved backend"); },
  async insert(command) { throw new Error("No approved backend"); },
  async delete(command) { throw new Error("No approved backend"); },
  async rename(command) { throw new Error("No approved backend"); },
};

const memory = betaMemoryTool(handlers);

const runner = client.beta.messages.toolRunner({
  max_iterations: 5,
  model: "claude-opus-5-5",
  max_tokens: 2048,
  tools: [memory],
  messages: [{ role: "user", content: "Remember my preferences" }],
});

for await (const message of runner) {
  console.info("Tool turn completed", message.stop_reason);
}
```

For full implementation examples, use WebFetch:

- `https://github.com/anthropics/anthropic-sdk-typescript/blob/main/examples/tools-helpers-memory.ts`

---

## Structured Outputs

### JSON Outputs (Zod — Recommended)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const ContactInfoSchema = z.object({
  name: z.string(),
  email: z.string(),
  plan: z.string(),
  interests: z.array(z.string()),
  demo_requested: z.boolean(),
});

const client = new Anthropic();

const response = await client.messages.parse({
  model: "claude-opus-5-5",
  max_tokens: 1024,
  messages: [
    {
      role: "user",
      content:
        "Extract: Jane Doe (jane@example.com) wants Enterprise, interested in API and SDKs, wants a demo.",
    },
  ],
  output_config: {
    format: zodOutputFormat(ContactInfoSchema),
  },
});

if (response.stop_reason !== "end_turn" || !response.parsed_output)
  throw new Error("Structured output is incomplete or refused");
const contact = response.parsed_output;
```

### Strict Tool Use

```typescript
const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 1024,
  messages: [
    {
      role: "user",
      content: "Book a flight to Tokyo for 2 passengers on March 15",
    },
  ],
  tools: [
    {
      name: "book_flight",
      description: "Book a flight to a destination",
      strict: true,
      input_schema: {
        type: "object",
        properties: {
          destination: { type: "string" },
          date: { type: "string", format: "date" },
          passengers: {
            type: "integer",
            enum: [1, 2, 3, 4, 5, 6, 7, 8],
          },
        },
        required: ["destination", "date", "passengers"],
        additionalProperties: false,
      },
    },
  ],
});
```
