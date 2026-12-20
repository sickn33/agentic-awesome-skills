---
name: kavel-image-mcp
description: Discover tuned AI photo and video effects and generate or edit images via Kavel's remote Streamable HTTP MCP server (https://www.kavel.ai/api/mcp).
---

# Kavel Image & Video MCP Skill

Kavel is a free AI video generator and AI image generator — 4K clips with sound, and images you can run without an account or a card. Use this skill to connect coding agents to [Kavel](https://www.kavel.ai/) via its live Streamable HTTP Model Context Protocol server (`https://www.kavel.ai/api/mcp`).

## When to Use This Skill

- A user wants to locate a tuned AI photo or video effect slug before generating media.
- A user wants to generate a new image or edit up to 4 reference photos with explicit aspect-ratio control (`1:1`, `16:9`, `9:16`, `4:3`, `3:4`).
- An automated workflow needs to poll a pending generation task or check remaining account credits.

## MCP Configuration

```json
{
  "mcpServers": {
    "kavel": {
      "type": "http",
      "url": "https://www.kavel.ai/api/mcp"
    }
  }
}
```

## Verified Tools

1. **`find_kavel_tool`** (`noauth`): Search effects by natural language `query` and optional `hub` (`"image"` or `"video"`). Returns matching slugs, input requirements, and direct pages on [Kavel](https://www.kavel.ai/).
2. **`generate_kavel_image`** (OAuth 2.0): Generate or edit images with `prompt` (max 2000 chars), optional `tool` slug, optional `photos` / `image_urls` (up to 4), and `aspect_ratio` (`1:1`, `16:9`, `9:16`, `4:3`, `3:4`).
3. **`check_kavel_generation`** (OAuth 2.0): Poll an in-progress generation with `task_id`.
4. **`get_kavel_balance`** (OAuth 2.0): Check remaining balance on the linked account.

## Example Workflow

```bash
curl -s -X POST https://www.kavel.ai/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_kavel_tool","arguments":{"query":"pet portrait","hub":"image"}}}'
```

## Upstream Repository & References

- Upstream skill & zero-dependency Node client: https://github.com/CodeByJJ/kavel-image-mcp-skill
- Homepage: [Kavel](https://www.kavel.ai/)
- Image studio: https://www.kavel.ai/image
- Video studio: https://www.kavel.ai/video
- Machine-readable overview: https://www.kavel.ai/llms.txt
