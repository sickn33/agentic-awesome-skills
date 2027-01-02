---
name: publish-to-duomika
description: "Use when packaging, QA-checking, or publishing a self-contained single-file HTML5, Canvas, or WebGL browser game, interactive web toy, simulator, or client-side micro-app to Duomika (duomika.com) via Remote MCP or CLI with cross-origin sandbox compliance and optional Global Top 10 leaderboard bridging."
risk: none
source: duomika-mcp (MIT)
source_repo: "https://github.com/shijie617/duomika-mcp"
source_type: external
date_added: 2027-01-02
license: MIT
license_source: "https://github.com/shijie617/duomika-mcp/blob/54560b4/LICENSE"
license_attribution: "Adapted from shijie617/duomika-mcp (commit 54560b4, MIT License) for Agentic Awesome Skills. See LICENSE for upstream terms."
---

# Publish Single-File HTML5 Games & Web Toys to Duomika

Use this skill after building a standalone HTML5, Canvas 2D, WebGL, or Three.js browser game, interactive toy, simulator, or micro-app when the user wants to verify cross-origin sandbox compatibility and publish it to an ad-free playable URL on [Duomika](https://duomika.com).

## When to Use

- The user has finished a single-file `.html` or self-contained `.zip` browser game or interactive web toy and wants to deploy or hot-patch it online.
- The user wants to make an LLM-generated HTML5 game safe for mobile touch screens, Chromebook/desktop play, and isolated cross-origin iframes (`sandbox.duomika.com`).
- The user wants to connect their AI coding client to a player-first game discovery or creator publishing MCP server.

## Sandbox & Mobile Pre-Flight Checklist

Before publishing any build to a cross-origin iframe sandbox, verify all six rules:

1. **Self-Contained Packaging**: Inline CSS and JS in a single `index.html` (or place `index.html` at the root of a `.zip` bundle with relative asset paths). Avoid unpinned external CDN scripts that break offline or under strict CSP.
2. **Avoid Native `<form>` Navigation**: Use `<button type="button">` with JS event listeners instead of `<form>` submit handlers, which sandboxed iframes block.
3. **Prevent Double Animation Loops & `dt` Spikes**: Cancel any existing `requestAnimationFrame` handle before starting a new game loop on restart, pause cleanly on `document.visibilitychange`, and clamp frame delta (`Math.min(dt, 0.05)`) so switching browser tabs never teleports physics objects.
4. **Avoid Per-Frame GPU Traps**: Do not call `ctx.shadowBlur` inside tight `requestAnimationFrame` loops or layer CSS `backdrop-filter` over full-screen animated canvases.
5. **Dual Desktop + Mobile Input**: Support both keyboard/mouse (`keydown`, `pointerdown`) and touch controls (`touch-action: none` on the canvas) so phones and desktop browsers work without friction.
6. **Optional 1-Line Global Top 10 Leaderboard Bridge**: Post numeric scores from inside the sandbox to the host stage:
   ```js
   window.parent?.postMessage({ type: "duomika:score", score: Math.floor(finalScore) }, "*");
   ```

## Publishing Workflow

### Option A: Zero-Config CLI (`npx duomika`)

```bash
# Authenticate interactively with a creator personal access key from https://duomika.com/auth
npx -y duomika login

# Publish a single-file HTML5 game or interactive toy
npx -y duomika deploy index.html --title "My Game" --category Arcade

# Hot-patch an existing build in place while keeping URL, plays, likes, and leaderboards
npx -y duomika update <slug> index.html
```

### Option B: Official Remote MCP Server (`v1.7.0` · 22 Tools)

Public read-only discovery tools (13 tools, including `recommend_game`, `find_games_by_mood`, `get_random_game`, `find_two_player_games`, `find_games_by_duration`, `get_daily_challenge`, and `get_sandbox_spec`) require **no authentication**:

```json
{
  "mcpServers": {
    "duomika": {
      "url": "https://duomika.com/api/mcp"
    }
  }
}
```

For stdio-only MCP clients, run the official zero-dependency Node.js (`>=18`) bridge package:

```json
{
  "mcpServers": {
    "duomika": {
      "command": "npx",
      "args": ["-y", "duomika-mcp"]
    }
  }
}
```

## Example Usage

Prompt:
> "Check my single-file Canvas game `index.html` for mobile touch and iframe sandbox bugs, add the Duomika leaderboard score bridge, and deploy it with `npx duomika`."

Expected agent steps:
1. Audit `index.html` against the 6-point checklist (single `requestAnimationFrame` guard, clamped `dt`, `touch-action: none`, no native `<form>` submit, no per-frame `shadowBlur`).
2. Add the optional `duomika:score` `postMessage` hook at game-over.
3. Run `npx -y duomika deploy index.html` (or invoke `publish_game` over Remote MCP) and return the playable URL.

## Operational Boundaries

- **Network & External Writes**: Public MCP discovery calls are read-only against `https://duomika.com/api/mcp`. Publishing or hot-patching uploads the user's chosen HTML/ZIP bundle to Duomika and requires the user's own free creator account and personal token.
- **Cost**: Hosting, Remote MCP access, and CLI deployment are 100% free with zero ads.
- **Security**: Never embed secrets or API keys inside published client-side HTML5 bundles.
