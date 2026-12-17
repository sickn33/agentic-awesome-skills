# Troubleshooting

Start with the smallest checks first. Never print secrets or the full MCP URL
when collecting diagnostics.

## Quick checks

```bash
curl --noproxy '*' -fsS http://127.0.0.1:3006/health
gemlatch doctor --port 3006 --cdp-port 9222
curl -s http://127.0.0.1:9222/json/version
tailscale funnel status       # if using Tailscale Funnel
gemlatch task status --port 3006
```

## Common failures

### MCP app says "The MCP server could not be reached"

1. Confirm the gateway is running and healthy locally.
2. Confirm the tunnel forwards to `127.0.0.1:3006` and the registered URL matches
   `https://<public-host>/mcp/<key>`.
3. Test from **outside** the tailnet/private network. A public `/health`
   returning `403` means the tunnel reached the gateway (the guard blocks public
   control-plane requests).
4. If Tailscale Funnel times out while status looks on:
   ```bash
   tailscale debug pick-new-derp
   ```
   wait a few seconds, then retest. Re-run the Funnel command if needed.
5. Check TLS/DNS, firewall, and that your tunnel supports POST requests and
   chunked request bodies (Google sends chunked POSTs + streaming responses).

### Allow / Deny card (exit code 4)

GemLatch intentionally returns `needs_human` and never auto-clicks Google's
confirmation card. Ask the user to review and click **Allow once** or **Always
allow** in the dedicated Chrome window. After approval, start a fresh delegate
task; an already-exited task may no longer accept tools.

Clicking the card by script is a compliance and security violation. Do not do it.

### Timeout (exit code 5)

Gemini Web (especially Neon/Chat mode) can be slow or temporarily busy. Check
`gemlatch task status --port 3006`; if the task is still active, wait or cancel
it, then retry once with `--timeout-sec 240` (or 300). Reduce the task scope and
make the prompt more specific.

### Completed unreported / missing result (exit code 7)

The model replied without a valid nonce-delimited result, refused to call tools,
or answered the wrong question. Cancel any leftover task:

```bash
gemlatch task cancel --port 3006 "<TASK_ID>" --abort-inflight
```

Retry with a clearer self-contained `--task-file`, instructing it to call
`get_pending_task` first and finish with `report_task_done`. Treat the output as
unreliable rather than accepting a paraphrased answer.

### Trigger/submission failed (exit code 12)

The composer state can get stuck after a previous run. Refresh the Gemini Web
tab (or ask the user to), confirm the URL is `https://gemini.google.com/app?hl=en`
and signed in, then retry. If CDP is wedged, restart the dedicated Chrome window
and rerun `gemlatch doctor`.

### Wrong number of tools / app shows 8 instead of 10

Start the gateway with `--enable-delegate`, then refresh and re-save the Custom
MCP App in Developer Mode. Confirm 10 tools appear. Switching from 8 to 10 tools
requires updating the registered app.

### Login / account / Developer Mode pages

Use a personal Google account, set account language to English (United States),
enable Gemini Apps Activity, and reload Gemini Web. A recovery/skip interstitial
may appear after login; if Gemini itself is signed in and shows the account,
dismiss the interstitial without changing credentials. Do not automate captcha
or security prompts; ask the user.

### Skill not loaded or not auto-discovered by the host agent

Copy the `gemlatch-delegate/` folder into the host's skills directory and start a
new session. For Google Antigravity, the global path is
`~/.gemini/config/skills/gemlatch-delegate/SKILL.md`. Some hosts require enabling
skills or a restart. Verify the agent's skill list shows `gemlatch-delegate`.
Skills are progressively disclosed: the host may activate this skill on its own
for read-only recon or review, but it will not always do so. Do not add an
always-on rule just to force it; ask explicitly if you want it used for a
specific task.

### Workspace or concurrency issues

One gateway has one active workspace. Do not run two delegates concurrently; a
second task can collide with the first workspace. Pass the narrowest
`--workspace` needed and, if other clients use the gateway root, reset it after
the task:

```bash
gemlatch workspace set "<WORKSPACE_ROOT>" --port 3006
```

### Rate limit or quota

Back off and keep tasks small. Do not rotate accounts or relay credentials to
work around limits.
