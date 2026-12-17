# Setup guide (GemLatch + HTTPS tunnel + dedicated Chrome + Gemini Developer Mode)

This guide describes one known-good deployment of the workflow. Check the
[GemLatch upstream docs](https://github.com/DicSeek/gemlatch) for the current
flags and platform support; this repository is not affiliated with GemLatch.

## 1. Prerequisites

- A personal Google account with Gemini Web access (Workspace accounts may not
  work) and **English (United States)** as its Google Account language.
- Gemini Apps Activity / History enabled.
- Developer Mode / Custom MCP Apps available in Gemini Web at
  `https://gemini.google.com/devmode` (availability can vary by region/account).
- Chrome/Chromium with remote debugging; Chrome 136+ requires a separate
  `--user-data-dir`.
- A **public HTTPS** endpoint that forwards to the local gateway (Tailscale
  Funnel, Cloudflare Tunnel, or ngrok). Localhost/private-only URLs are rejected
  by Gemini Web's MCP registration.
- The GemLatch release archive for your OS (Rust 1.96+ only if building from
  source). Tested workflow: GemLatch v0.7.0.

## 2. Install and configure the gateway

Download/extract the GemLatch release from
[upstream releases](https://github.com/DicSeek/gemlatch/releases/latest) and
verify checksums. Keep the binary and config outside any repository you expose
to the agent.

Create a private config directory and key:

```bash
mkdir -p "$HOME/.gemlatch"
chmod 700 "$HOME/.gemlatch"
cp "<gemlatch-extract>/allowlist.toml" "$HOME/.gemlatch/allowlist.toml"
chmod 600 "$HOME/.gemlatch/allowlist.toml"
# First gateway start can create the key; or copy/generate one with 0600 perms.
```

In `allowlist.toml`, enable delegation mode:

```toml
enable_delegate = true
```

Start the gateway with the sandbox root set to your projects directory:

```bash
gemlatch \
  --root "$HOME/Projects" \
  --allowlist "$HOME/.gemlatch/allowlist.toml" \
  --key-file "$HOME/.gemlatch/secret.key" \
  --host 127.0.0.1 --port 3006 \
  --enable-delegate
```

Run it under a service manager (launchd on macOS, systemd on Linux) so it
survives terminal exits. Keep `shell_exec`, `unrestricted-fs`, and `read-image`
off unless you need them. Expected health:

```bash
curl --noproxy '*' -fsS http://127.0.0.1:3006/health
# status=ok, tools=10, delegate=true, fs_mode=sandbox, redaction=true
```

## 3. Expose a public HTTPS tunnel

Any HTTPS tunnel that forwards to `127.0.0.1:3006` works. Tailscale Funnel
example:

```bash
tailscale funnel --bg --yes --https=443 http://127.0.0.1:3006
tailscale funnel status
```

The public base URL is typically `https://<machine>.<tailnet>.ts.net`, and the
MCP endpoint is:

```text
https://<public-host>/mcp/<key>
```

`<key>` is the 43-character secret in `secret.key`. **Do not share or commit this
URL.** Treat the path as a password.

Validate the tunnel from outside the tailnet (for example via another network or
an HTTP proxy); requests to `/health` from outside should return `403`, which
proves the Funnel reached the gateway's control-plane guard. Local `curl` may
resolve to the tailnet address and give a misleading result.

If the Funnel silently stops answering while `tailscale funnel status` still
looks enabled, refresh the relay path:

```bash
tailscale debug pick-new-derp
```

Then retest the external `/health`. Restart Funnel if needed.

## 4. Launch dedicated Chrome for Gemini Web

Use a dedicated profile, not your everyday browser window. On macOS:

```bash
open -na "Google Chrome" --args \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.gemlatch-chrome-profile" \
  "https://gemini.google.com/app?hl=en"
```

On Linux:

```bash
google-chrome \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.gemlatch-chrome-profile" \
  "https://gemini.google.com/app?hl=en"
```

Sign in once with the Gemini account; keep this window open and its UI in
English. Do not browse unrelated sites in this profile or change its language.
Verify CDP:

```bash
curl -s http://127.0.0.1:9222/json/version
```

## 5. Register the Custom MCP App in Gemini Developer Mode

1. Open `https://gemini.google.com/devmode?hl=en` (or **Developer Mode** in
   Gemini Web's Preferences).
2. Create a new app, name it `GemLatch` (or your own name; pass the same name
   without `@` to `--mention`), and paste the full public MCP URL
   `https://<public-host>/mcp/<key>`.
3. Choose **Streamable HTTP** and connect. Expect **10 tools** with
   `--enable-delegate` (8 default, 12 with read-image). If the tool count is
   stale after changing gateway flags, refresh/re-save the app.
4. Keep the URL secret. In the Git repository, never add your real URL, key,
   or screenshots of it.

## 6. Readiness check

```bash
gemlatch doctor --port 3006 --cdp-port 9222
```

Required checks should pass: gateway reachable, delegate mode enabled, CDP
connected, Gemini tab found, logged in, input ready. `doctor` may warn that it
cannot detect a non-standard/Tailscale tunnel; verify external reachability
separately. If `gemini_language` fails, change the Google Account language to
English (United States) and reload.

## 7. Install this skill and run a smoke test

Copy `skills/gemlatch-delegate/` into your agent's skills directory and start a
new agent session so the skill is loaded. The skill is auto-discovered: the host
sees only its name and description first and may decide on its own to activate
it for multi-file read-only recon or review. You can still ask explicitly.

Host-specific global paths:

- **Google Antigravity CLI:**
  ```bash
  mkdir -p ~/.gemini/config/skills
  cp -R skills/gemlatch-delegate ~/.gemini/config/skills/gemlatch-delegate
  ```
  Start a new Antigravity session after copying. Do not install an always-on
  rule; Antigravity needs no rule for skills to be discovered and chosen by the
  model.
- **Other agents:** copy into that host's documented global skills directory
  (for example `~/.agents/skills/` or `~/.claude/skills/`). Some hosts require a
  restart or enabling skills in settings.

Or run the CLI yourself.

Create a tiny isolated test workspace inside your gateway root:

```bash
mkdir -p "$HOME/Projects/gemlatch-smoke"
printf 'print("hello gemlatch")\n' > "$HOME/Projects/gemlatch-smoke/hello.py"
printf '# Smoke test\nRead hello.py when asked.\n' > "$HOME/Projects/gemlatch-smoke/README.md"
```

Run a read-only recon with a 180–300 second timeout. Inspect the JSON report and
confirm `exit_code=0`, `changed_files=[]`, and a truthful summary. Remove the
smoke workspace afterward.
