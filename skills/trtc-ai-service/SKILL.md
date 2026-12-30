---
name: trtc-ai-service
description: "Build AI customer service powered by Tencent Cloud TRTC Conversational AI (voice-first)."
category: development
risk: critical
source: community
source_type: community
source_repo: Tencent-RTC/agent-skills
date_added: "2026-12-11"
author: Tencent RTC Team
license: MIT
license_source: "https://github.com/Tencent-RTC/agent-skills/blob/main/LICENSE"
tags: [trtc, real-time-communication, sdk-integration, multi-platform]
tools: [claude-code, cursor, codebuddy, codex-cli]
---

# AI Customer Service Skill (v1.2)

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

Build AI customer service powered by Tencent Cloud TRTC Conversational AI (voice-first). Covers voice agent setup, knowledge base, human handoff, tool calling, session summary and backend integration.

### Working from this catalog

For TRTC customer service, use a fictional ticket and a human handoff condition. Verify escalation when no supported answer is found. Keep customer records out of the demo.

### Upstream implementation reference

The following host-specific procedures describe a separate installation. In AAS, skip session gates, reporting, hooks, tool mandates and automatic delegation. Do not run missing modules from the user's working directory. Use the platform checks above even when the upstream runtime is absent.



> This document is the Coding Agent's execution SOP. It also serves as a user-friendly guide reference.
> For any natural-language intent involving "build / integrate AI customer service," the AI must **read this file first** before taking action.
> All script calls must strictly follow §10 Tool Whitelist.

---

## 0. Path Baseline (SKILL_ROOT / PROJECT_ROOT) —— 🔴 Top Priority — Read First

All runtime assets of this Skill (`capabilities/`, `scripts/`, `scenarios/`, `auto_adapters/`,
`start.sh`) reside in the **Skill's own directory** and are **not necessarily** at the user's workspace root.
The Skill can be installed in arbitrary locations: a project subdirectory, `.agents/skills/`, `.codebuddy/skills/`,
and will work across IDEs (Claude Code / Codex / Cursor) in the future. Therefore, **never assume "Skill root == Workspace root."**

### 0.1 Definition of the Two Roots

| Variable | Meaning | How to Obtain |
|---|---|---|
| `SKILL_ROOT` | **Skill's own directory** (contains `SKILL.md` / `scripts/` / `capabilities/` …) | = The absolute path of the **Base directory** injected by the system when this Skill is loaded. The Agent must remember it. |
| `PROJECT_ROOT` | **User's current project root** (= workspace root; the integration target for Path B) | = The absolute path of the current workspace root. |

> Demo path (A) uses `SKILL_ROOT` (fetch capability sources + start core) and `PROJECT_ROOT` (where demo artifacts land);
> Integration path (B) uses `SKILL_ROOT` (fetch capability sources + start core) and `PROJECT_ROOT` (integration target).
> These two **may or may not be the same** — do not mix them up.

### 0.2 Hard Rules for Path Usage

1. **All commands that call Skill-bundled scripts / assets must use the absolute path of `SKILL_ROOT`**, e.g.:
   ```bash
   cd "$SKILL_ROOT" && python3 scripts/add-capability.py ...
   # or
   python3 "$SKILL_ROOT/scripts/add-capability.py" ...
   ```
   **Do not** write bare relative paths (e.g., `python3 scripts/...`) assuming they resolve against the workspace root — that was the root cause of bugs in previous versions.
2. For all command templates in this document that contain `$SKILL_ROOT` / `$PROJECT_ROOT`, the Agent **must substitute them with actual absolute paths** before execution.
3. The scripts themselves (`start.sh` / `add-capability.py` / `post-install-patch.py`) already self-locate
   (via `__file__` / `BASH_SOURCE`), so as long as you invoke them with their **absolute path**, they work regardless of cwd.
4. If `SKILL_ROOT` cannot be determined immediately, fall back to a one-shot detection (do not ask the user to move directories):
   ```bash
   find "$PWD" -maxdepth 4 -name SKILL.md -path '*ai-service*' 2>/dev/null | head -1
   ```
   If still not found, ask the user where the Skill is installed. **Never ask the user to move the Skill directory to the workspace top level.**

---

## 1. When to Use This Skill

**Trigger conditions** (activate this Skill if any match):
- The user message contains one of the §triggers.keywords
- The user message contains "TRTC" and refers to "customer service / after-sales / customer support"
- The user, in a session where this Skill is already loaded, explicitly expresses "let's start / run it / integrate it"

**Not applicable** (refuse and explain):
- Purely a general voice conversation demo (not customer service business) → direct to the conversation-core README
- Requires digital human / outbound phone calls → not in current scope
- User is in a non-TRTC ecosystem (Agora / Shengwang) → suggest the corresponding Skill

> **Product positioning note**: This Skill encapsulates **TRTC Conversational AI (voice)** capabilities. The selling point is "voice customer service."
> Therefore the demo scenario (Path A) is voice-first. If the user only wants plain text and merely reuses the RTC channel, advise them to configure it themselves.
> This Skill does **not** generate artifacts for text-only scenarios.

---

## 2. Interaction Language Detection (Hard Constraint Throughout the Process)

> **Purpose**: Throughout the setup process, all of the AI's guidance text, `ask_followup_question` questions / options,
> prompts, and summaries must **follow the natural language of the user's first prompt**. Do not hardcode Chinese.

**Detection rules** (complete after Skill start, before §3; store the result in the internal variable `interaction_lang`):
- Use the **message that triggered this Skill** as the basis for detection
- Predominantly Chinese → `interaction_lang = zh`
- Predominantly English (or other non-Chinese language) → `interaction_lang = en` (approximate other languages with English)
- If the user explicitly requests a language switch mid-session → update `interaction_lang` immediately and apply to all subsequent interactions

**Scope (must be followed)**:

| Scenario | Requirement |
|---|---|
| Path selection options | question and each option use `interaction_lang` |
| Path B Q&A dialogue | use `interaction_lang` |
| Three-Keys setup dialogue | use `interaction_lang` |
| Contract alignment options and checklist | use `interaction_lang` |
| Post-launch entry list / trial suggestions | use `interaction_lang` |
| Error recovery / warning messages | use `interaction_lang` |

**Relationship with artifact UI language** (only Path A involves UI):
- `interaction_lang` controls the language of the **setup process dialogue**.
- **Path A** artifact UI default language (`recipe.yaml metadata.language`) **defaults to following `interaction_lang`**,
  unless the user specifies otherwise.
- **Path B** generates no UI, so there is only "dialogue language," not "artifact UI language." Delivered code comments / READMEs use `interaction_lang`.

> Do not default to Chinese in conversations just because SKILL.md itself is originally written in Chinese. **Follow the user's language.**

---

## 3. Environment Check (Fully Automatic — No User Action Needed)

> **AI guidance text** (output the following in `interaction_lang`):

Before we officially start, the system will automatically check if your runtime environment meets the requirements. You don't need to do anything for this step — just wait a moment.

**Checks performed**:
- Python version >= 3.9
- Skill directory files are intact
- Whether the three keys (cloud service credentials) have been configured

If all checks pass, we'll automatically move to the next step. If something fails, the system will tell you exactly what's missing and how to fix it.

---

**AI execution actions** (substitute `$SKILL_ROOT` in all commands with the absolute path determined in §0 before execution):

### 3.1 Python ≥ 3.9
```bash
python3 -c "import sys; assert sys.version_info >= (3, 9), sys.version" && echo OK || echo BAD_PY
```
Fail → tell the user:
> Your Python version is too old. You need version 3.9 or above. You can download the latest version at https://www.python.org/downloads/. Once installed, we'll continue.

**Do not proceed** until the Python version is satisfied.

### 3.2 SKILL_ROOT Verification
```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/manifest.yaml" && echo OK || echo MISSING
```
- OK → path baseline is correct. Continue.
- MISSING → `$SKILL_ROOT` was set incorrectly. Use the `find` fallback from §0.2 item 4 to re-determine `SKILL_ROOT`, then rerun this check. Only ask the user for the Skill install location if it still fails.

### 3.3 .env Status
```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/.env" && echo OK || echo MISSING
```
- OK → First run `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type all` (the file may have been copied from the template but not filled in yet). All ok → tell the user:
  > I see you've configured your keys before. We can reuse them directly. If you want to reconfigure, just let me know.
  Can skip §5 (unless the user explicitly wants to "reconfigure keys"). Any failure → §5 (already-valid entries need not be refilled).
- MISSING → The first step must be §5 Three-Keys Configuration.

---

## 4. Path Selection

> **AI guidance text**:

Environment check passed! Now let's make a choice — how would you like to get started?

---

**First required action**: Use the `ask_followup_question` tool to present a **single-choice question**:

```json
[{
  "id": "path",
  "question": "How would you like to set up your AI customer service?",
  "options": [
    "Quick Start — Get the agent running right away. You'll see the results in your browser (a web chat window + ticket management dashboard). You'll need to configure 3 keys, and the system will automatically install default capabilities. You should see results within 2-3 minutes. Best for first-timers who want to see 'what this thing looks like'",
    "Integrate into My System (backend capabilities only) — If you already have your own website or app and want to plug in the AI customer service 'brain', choose this. The system will provide a set of API interfaces with no web UI generated. You'll need to configure 3 keys, then choose the interaction mode and additional capabilities"
  ],
  "multiSelect": false
}]
```

- Choose A → Go to §6 (Path A: Quick Start)
- Choose B → Go to §7 (Path B: Integrate into My System)

> Fallback when Coding Agent does not support `ask_followup_question`:
> List both paths in natural language and collect the user's answer from the conversation. **Do not make assumptions.**

**Key boundaries the AI should proactively explain**:
> Whichever you choose, I'll walk you through it step by step. Here's a quick summary of the two paths:
> - Quick Start: I'll generate a complete customer service web interface for you. You'll be able to see and experience it right in your browser.
> - Integrate into My System: I'll give you the AI customer service backend capabilities only (API interfaces). The UI is yours — I'll hand you the API docs and sample code, and your developers can connect to them directly.

---

## 5. Three-Keys Configuration

> **Trigger condition**: §3.3 returned MISSING, or a key was subsequently judged as failed by verify-credentials.py.
> Substitute `$SKILL_ROOT` in commands with absolute paths before execution.

---

> **AI guidance text**:

To get the customer service agent running, you'll need to configure 3 keys — they're the access passes for cloud services. Don't worry, I'll walk you through each one.

We'll go in this order: **first** register and create the voice agent on the TRTC standalone site (this is the "core"), **then** get the Tencent Cloud API Key (this is the "control plane" that issues temporary credentials), **last** the LLM API Key (this is the "brain").

> **⚠️ Link Usage Red Line (violation = defect)**:
> The console URLs below are **full URLs with tracking parameters** (`utm_campaign`, `_channel_track_key`, …). When presenting these links to users, the Agent **MUST copy-paste the full URL verbatim — do not simplify, truncate, or strip query parameters**. These are marketing attribution entry points; simplifying the links causes tracking data loss.

**Console links (VERBATIM)**:

| Purpose | Chinese users (show both, China site first) | English users (show only this) |
|---|---|---|
| Key 1 · TRTC (SDKAppID + SDKSecretKey) | 国内站：https://console.cloud.tencent.com/trtc/app?utm_campaign=skill&_channel_track_key=lDTHxeje<br>海外站：https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy | https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy |
| Key 2 · Tencent Cloud API | 国内站：https://console.cloud.tencent.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5-%E5%9B%BD%E5%86%85&utm_campaign=skill&_channel_track_key=hTRQ0ctd<br>海外站：https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s | https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s |

Never show the 国内站 links to English users. Tell Chinese users to get Key 1 and Key 2 from the **same site**.

---

### 5.1 How Keys Are Collected

**Only the SDKAppID is collected in chat.** The SDKSecretKey, SecretId / SecretKey and the LLM key / URL / model are typed into `.env` **by the user**. Never ask for a secret in chat; if the user pastes one anyway, do not repeat it — ask them to put it in `.env` instead.

**Step 0 · Prepare `.env`.** Confirm `.env` is git-ignored if the project is a git repo (add it to `.gitignore` first if not), then:
```bash
cd "$SKILL_ROOT/capabilities/conversation-core" && (test -f .env || cp .env.example .env) && chmod 600 .env
```

---

### 5.2 Step 1 · Collect the SDKAppID (chat)

**Short-circuit**: If session already has root-collected `sdkappid` (non-zero int, from `trtc/flows/collect-sdkappid.md`), do not ask — just write it.

Otherwise **the AI should say** (link per the table above):
> Key 1 — TRTC Application Credentials. This is the voice channel for your agent.
> 1. Go to <Key 1 link> and log in / register
> 2. Create an **RTC Engine** application (supports Conversational AI)
> 3. Inside the app, find the **SDKAppID** (a number) and **send me only the SDKAppID**

After receiving it (or on short-circuit):
1. Check it is all digits
2. Edit only the `TRTC_SDK_APP_ID=` and `TRTC_REGION=` lines of `.env` (no secrets are in the file yet). `TRTC_REGION` is derived, never asked: SDKAppID starting with `14` or `16` → `cn`, any other valid SDKAppID → `intl`; keep an existing value the user set explicitly


---

### 5.3 Step 2 · User Fills In the Rest of `.env`

**The AI should say** (substitute the absolute path of `$SKILL_ROOT/capabilities/conversation-core/.env`; links per the table above; translate to Chinese for Chinese users):
> SDKAppID saved. Please open this file and fill in the remaining keys yourself, then save and reply "done" — I'll verify them all:
> `<absolute .env path>`
>
> 1. **`TRTC_SDK_SECRET_KEY`** — the rest of key 1, on the same application page under "Server-side Integration". ⚠️ The server-side **SDKSecretKey**, not the client-side STSecretKey
> 2. **`TENCENT_CLOUD_SECRET_ID` / `TENCENT_CLOUD_SECRET_KEY`** — key 2, Tencent Cloud API credentials (permissions, STS tokens). Same account and site as key 1, no need to register again:
>    - <Key 2 link>
> 3. **`LLM_API_KEY` / `LLM_API_URL` / `LLM_MODEL`** — key 3, the "brain". Any OpenAI-compatible provider you already use; all three values must come from the same provider. For OpenAI you can keep the default URL and model

If the user asks where to get an LLM key, show this table (do not pick for them):

| Provider | Key page | Model selection |
|----------|----------|-----------------|
| OpenAI | https://platform.openai.com/api-keys | Chat Completions model enabled for this project |
| Anthropic | https://console.anthropic.com/settings/keys | Claude model supported by the [OpenAI compatibility layer](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google AI | https://aistudio.google.com/apikey | Gemini text model available through the [OpenAI-compatible endpoint](https://ai.google.dev/gemini-api/docs/openai) |
| DeepSeek | https://platform.deepseek.com/api_keys | Enabled chat model |
| Together | https://api.together.ai/settings/api-keys | Exact hosted model ID |
| Groq | https://console.groq.com/keys | Exact hosted model ID |

Check streaming and tool support for the chosen model. Set `LLM_API_URL` to the full Chat Completions endpoint expected by the demo and use the exact model ID shown for that account. Never send a provider’s key to a different host.

**Step 3 · Verify.** After the user replies, run `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type all`. Parse per §5.5: all `ok:true` → continue; any failure → list every failing item at once, ask the user to fix it **in `.env`** and reply again, then re-run.

---

### 5.4 Security Constraints (Red Lines — Violations Are Defects)
- Never ask for a secret in chat — only the SDKAppID is collected there
- Never pass keys as CLI args; `verify-credentials.py` reads `.env` itself
- Never echo keys and never read secret values out of `.env`
- Never log keys; scripts output only `ok`/`error`/`latency_ms`
- `.env` is `chmod 600` (done in Step 0)

### 5.5 Error Codes → AI Response Templates

On failure, ask the user to fix the entry **in `.env`** and reply — never ask them to send the key in chat.

| error | Meaning | What the AI should tell the user |
|---|---|---|
| E000 | Credential not configured / empty | "This entry in `.env` is still empty — fill it in, save, and let me know" |
| E001 | Tencent Cloud API verification failed | "Tencent Cloud API verification failed. Common causes: ① Id/Key order might be swapped ② Key may have been disabled ③ STS service not enabled on your account ④ the key is from a different site than key 1. Please check in `.env` and let me know" |
| E002 | TRTC verification failed | "TRTC verification failed. Please double-check in `.env`: ① Does the SDKAppID belong to your account ② Did you mix up SDKSecretKey and STSecretKey" |
| E003 | LLM verification failed | "LLM verification failed. Please check that `LLM_API_KEY`, `LLM_API_URL` and `LLM_MODEL` in `.env` all come from the same provider" |
| E004 | Network unreachable | "Cannot reach the verification server. Please check: ① Do you need a proxy ② Is there a corporate firewall ③ Is your network working. You can also skip deep verification and continue" |

---

## Integration and verification

See [integration and verification](references/integration-and-verification.md) for the applicable steps, required inputs and checks.

## Troubleshooting

See [troubleshooting](references/troubleshooting.md) for the applicable steps, required inputs and checks.

## 12. AI Tool Whitelist (Mandatory)

> Substitute all `$SKILL_ROOT` / `$PROJECT_ROOT` with absolute paths before execution. Always `cd "$SKILL_ROOT"` or use absolute paths when calling scripts.

### 12.1 Allowed Commands (execute_command)

| Command | Purpose |
|---|---|
| `python3 -c "import sys; assert sys.version_info >= (3,9)"` | Prerequisite check |
| `test -f "$SKILL_ROOT/<path>" && echo OK \|\| echo MISSING` | File existence check |
| `find "$PWD" -maxdepth 4 -name SKILL.md -path '*ai-service*'` | SKILL_ROOT fallback detection |
| `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py [--type tencent\|trtc\|llm] [--no-deep]` | Key verification |
| `cd "$SKILL_ROOT" && python3 scripts/add-capability.py <names> --apply --json [--target-project "$PROJECT_ROOT"] [--tech-stack ...]` | Capability assembly |
| `cd "$SKILL_ROOT" && python3 scripts/post-install-patch.py` | Post-install patch |
| `cd "$SKILL_ROOT" && python3 scripts/contract-adapt.py <name> [--curl-file ... \| --openapi-file ...] --json` | API contract adaptation |
| `cp "$SKILL_ROOT"/scenarios/customer-service/ui/voice-customer-service/{index.html,app.js,styles.css,data.js,mock-shop.json,tokens.css} "$PROJECT_ROOT"/ai-customer-service-demo/` | UI overlay (Path A only) |
| `cp -R "$SKILL_ROOT"/scenarios/customer-service/ui/admin-board/. "$PROJECT_ROOT"/ai-customer-service-demo/admin/` | Admin board mount (Path A only) |
| `mkdir -p "$PROJECT_ROOT"/ai-customer-service-demo/admin` | Create demo deployment directory (Path A only) |
| `echo "WEB_DEMO_DIR=<path>" >> "$SKILL_ROOT"/capabilities/conversation-core/.env` | Write demo directory path (Path A only) |
| `cd "$SKILL_ROOT" && bash start.sh [--port N] [--https]` | Launch |
| `cd "$SKILL_ROOT" && nohup bash start.sh > /tmp/ai-cs-start.log 2>&1 &` | Background launch |
| `sleep N && curl -sS http://localhost:3000/api/v1/health` | Health check |
| `tail -80 /tmp/ai-cs-start.log` | Startup failure diagnostics |
| `lsof -ti :3000 -sTCP:LISTEN` | Check port usage |
| `chmod 600 "$SKILL_ROOT/capabilities/conversation-core/.env"` | Tighten permissions |

### 12.2 Forbidden Commands

| Command | Reason Prohibited |
|---|---|
| `python3 scripts/setup-credentials.py validate-tencent-cloud --secret-id ...` | Key passed via command line → shell history leak |
| `echo $TENCENT_CLOUD_SECRET_ID` | shell history leak |
| `cat "$SKILL_ROOT/capabilities/conversation-core/.env"` | May leak via terminal recording / screenshots |
| `git add . && git commit` | Credentials may be committed by mistake |
| Any command with plaintext keys as arguments | Same as above |
| Bare relative paths to call scripts (`python3 scripts/...` without `cd "$SKILL_ROOT"`) | Wrong cwd assumption → can't find assets |

### 12.3 File Write Whitelist (write_to_file)

| Path | Purpose |
|---|---|
| `$SKILL_ROOT/capabilities/conversation-core/.env` | Key write |
| `$PROJECT_ROOT/<adapter rendered artifact>` | Path B: integration samples (written by script, not AI) |
| `$SKILL_ROOT/capabilities/<cap>/src/adapters/user_custom.py` | Generated by contract-adapt.py |
| `/tmp/adapt_<cap>.curl.txt` | Temporary storage for user's curl |
| `/tmp/ai-cs-start.log` | nohup startup log |

Other file writes require **explicit user confirmation** before writing.
**Special note**: `capabilities/conversation-core/src/agent.py` and `capabilities/conversation-core/src/server.py` are the skeleton layer. The AI should **not** directly edit them by hand.

---

## 13. Design Standards Reference (Path A UI Only)

> Path B generates no UI. This section does not apply to Path B.

Path A UI must follow `$SKILL_ROOT/scenarios/customer-service/ui/design-system/DESIGN_GUIDELINES.md`:

| Item | Mandatory Requirement |
|---|---|
| Theme | Light glassmorphism locked (soft purple + light pink + pale blue ambient over `#f7f3ff`; no dark mode toggle) |
| Colors | Everything via CSS variables from `tokens.css`; **no hardcoded hex values** |
| Font | `SF Pro / Inter / Helvetica Neue`, Chinese fallback to system default |
| Icons | Lucide / Phosphor style monoline SVG icons, sizes: 16/20/24/32 |
| Emoji | **Completely disabled** in the UI rendering layer (use SVG icons + text instead) |
| Glassmorphism panels | `backdrop-filter: blur(20px)` + `@supports` fallback |

### 13.1 Top Bar LED Tooltip Convention

The 3 LEDs in the top right each show a tooltip on hover:

| LED | Title | Explanation |
|---|---|---|
| Cloud | Tencent Cloud API | Control-plane (CAM/STS); used to issue temporary credentials |
| TRTC | TRTC (Real-Time Communication) | Data-plane media channel; carries voice streams / subtitles / custom messages |
| LLM | LLM provider | Inference engine; OpenAI-compatible protocol; swappable with DeepSeek / GPT / Claude, etc. |

---

> **Final Reminders** (for the Coding Agent to internalize):
> - 🔴 **Path baseline first**: Determine `SKILL_ROOT` (= injected Base directory) and `PROJECT_ROOT` per §0 before anything else.
>   Always `cd "$SKILL_ROOT"` or use absolute paths for all script/asset commands. **Never ask the user to move directories.**
> - At each step, first call the tool to get facts, then explain to the user (don't answer from memory)
> - Tool call failure → give the user a stderr summary; **do not** hide errors
> - Uncertain field / path → use `read_file` to check the manifest, then answer
> - Strictly follow §12 Tool Whitelist and §5.4 Security Red Lines throughout
> - **This Skill's selling point is voice**; text-only requests → advise the user to configure it themselves; do not generate artifacts
> - **Path A** must run all 6 steps. Never skip Step 2.5 (post-install-patch) or Step 3 (UI overlay)
> - **Path B** never generates any UI; core end-to-end verified + incremental capabilities provide specs/mocks/samples only
> - human-handoff legacy API field is `state` (values: `waiting/connected/closed/canceled/timeout`), not `status`/`queued`/`cancelled`

---

## Runtime requirements

The [upstream Tencent RTC suite](https://github.com/Tencent-RTC/agent-skills) distributes its runtime separately. Check the [product documentation](https://trtc.io/document) for platform support. If a helper is absent, give a plan and identify the missing dependency. Do not fetch or activate hooks automatically.

## Limitations

- This entry contains skill instructions only; runtime scripts, hooks and MCP helpers are distributed from the official repository and are not bundled here.
- Requires a valid Tencent Cloud account, SDKAppID and UserSig for live integration; documentation lookup works without credentials.
- Platform-specific setup (Web, iOS, Android, HarmonyOS NEXT, Flutter, Electron) must be matched to the target project; unsupported combinations are reported rather than guessed.

## Examples

```text
User request: Add video conferencing to my React app
Inputs: existing React project, TRTC SDKAppID
Expected result: step-by-step guided integration with working code, verified in the project
```

```text
User request: 帮我集成离线推送，报错 800006
Inputs: target platform (Android/iOS/Flutter), push configuration
Expected result: diagnosis of error 800006 with the correct registration steps
```
