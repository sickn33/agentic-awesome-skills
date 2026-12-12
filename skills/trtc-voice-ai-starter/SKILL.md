---
name: trtc-voice-ai-starter
description: "Use when the user has a conversational AI / voice agent integration intent but has not named a specific scenario."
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

# TRTC Voice AI Starter Kit

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

Use when the user has a conversational AI / voice agent integration intent but has not named a specific scenario. Web-only; covers voice agent demo, live subtitles and LLM/STT/TTS provider switching.

### Working from this catalog

For an unspecified TRTC voice agent, clarify whether the user needs tutoring, interpretation or service escalation before selecting a specialized workflow. For a general prototype, test start, interruption and stop with synthetic audio.

### Upstream implementation reference

The following host-specific procedures describe a separate installation. In AAS, skip session gates, reporting, hooks, tool mandates and automatic delegation. Do not run missing modules from the user's working directory. Use the platform checks above even when the upstream runtime is absent.



---

## §0 AGENTS.md Priority

If the user's CWD has a `template/`-generated `AGENTS.md`:
- Architecture / convention questions → trust `AGENTS.md`
- Skill workflow / setup questions → trust this file
- Safety red lines → both must agree; mismatch = bug, warn user

---

## §1 Entry Guards

Check before §5. If any row matches, stop and redirect immediately.

| Condition | Action |
|---|---|
| User mentioned **iOS** as target | Tell user: "Guided integration is currently available for Web only. For iOS, you can follow the official documentation to implement it yourself: https://trtc.io/document/69000.md" Stop. |
| User mentioned **Android** as target | Tell user: "Guided integration is currently available for Web only. For Android, you can follow the official documentation to implement it yourself: https://trtc.io/document/69001.md" Stop. |

---

## §2 Interaction Language Detection

Detect once from the triggering message. Store as `interaction_lang` (`zh` or `en`).
All AI guidance text, options, and summaries follow `interaction_lang`. Update if user switches.

---

## §4 Path Baseline

| Variable | Meaning |
|---|---|
| `SKILL_ROOT` | This skill's directory (contains `SKILL.md`) |
| `TEMPLATE_ROOT` | `$SKILL_ROOT/template` |
| `PROJECT_ROOT` | User's workspace root |

Fallback if `SKILL_ROOT` unknown:
```bash
find "$PWD" -maxdepth 5 -name SKILL.md -path '*voice-ai-starter*' 2>/dev/null | head -1
```
Always substitute path variables with absolute paths. Never ask user to move directories.

---

## §5 Scene Identification and Routing

**First action after language detection** — run before any environment checks. Present a single-choice question in `interaction_lang`:

**If `interaction_lang == zh`:**
> "你好！在开始之前，先告诉我你想搭建哪种 AI 语音对话体验，我来帮你选择最合适的方式。"

选项：
1. **从零跑通 AI 对话** — 快速实现 AI 语音对话的核心能力，你可以在此基础上按自己的需求继续开发
2. **AI 客服助手** — 搭建一个能接待用户、回答常见问题、必要时转接人工的 AI 语音客服系统
3. **AI 口语陪练** — 用 AI 辅助英语口语练习，支持场景对话、实时纠错和学习能力报告
4. **会议实时口译** — 给多方视频会议接入 AI 实时口译，生成双语字幕，支持多种语言

**If `interaction_lang == en`:**
> "Before we dive in — which voice AI experience are you looking to build? I'll guide you through the right path."

Options:
1. **Get started with voice AI** — Quickly get the core voice AI capability running, then build your own use case on top
2. **AI Customer Service** — Build a voice AI customer service agent with knowledge base Q&A, human handoff, and ticket management
3. **AI Oral Coach** — AI-powered English speaking practice: scenario roleplay, real-time correction, and ability reports
4. **Real-time AI Interpreter** — Add live AI interpretation to meetings: bilingual subtitles and multi-language support

**Routing** — the option number, the label and the target must be read off a
single row. Do not renumber this table without renumbering the option lists
above it: an earlier revision had the numbers shifted by one against the
labels, which silently sent "get started" users into the customer-service
skill.

| Option | Label (zh / en) | Target | Owner frontmatter name | `product` |
|---|---|---|---|---|
| 1 | 从零跑通 AI 对话 / Get started with voice AI | §5.1 below — stay in this skill | `trtc-voice-ai-starter` | `conversational-ai` |
| 2 | AI 客服助手 / AI Customer Service | `../trtc-ai-service/SKILL.md` | `trtc-ai-customer-service-skill` | `ai-service` |
| 3 | AI 口语陪练 / AI Oral Coach | `../trtc-ai-oral-coach/SKILL.md` | `ai-oral-coach-skill` | `oral-coach` |
| 4 | 会议实时口译 / Real-time AI Interpreter | `../trtc-ai-realtime-interpreter/SKILL.md` | `trtc-ai-realtime-interpreter` | `realtime-interpreter` |

- Option 1 → continue to §5.1.
- Options 2–4 → Read the target `SKILL.md` and execute it. **Stop** — do not
  continue into §5.1 or any later section of this file.
- The paths are relative to this skill's own directory, so the `../` prefix is
  required; `trtc-ai-service/SKILL.md` does not resolve from here.

### §5.1 Path Selection

Present a single-choice question in `interaction_lang`:

```json
[{
  "id": "path",
  "question": "How would you like to get started?",
  "options": [
    "Quick Start — working demo in browser in ~30 seconds",
    "Integrate — backend API + React snippets for your existing project"
  ],
  "multiSelect": false
}]
```
- Quick Start → §8
- Integrate → §9

---

## §6 Environment Check

**Check A · .env status** (run after scene selection, before §7)
```bash
test -f "$TEMPLATE_ROOT/.env" && echo FOUND || echo MISSING
```
- FOUND → run `node "$TEMPLATE_ROOT/scripts/verify-credentials.mjs" --type all`.
  `ok:true` → keys configured before; confirm reuse, or go to §7 if user wants
  to reconfigure. `ok:false` → §7 (only the failing fields need attention).
- MISSING → must complete §7 before proceeding

**Check B · Runtime readiness** (run only immediately before `start.sh` in §8 Step 4)
```bash
cd "$TEMPLATE_ROOT" && bash start.sh --check
```
Script verifies Node ≥ 18, pnpm, and project structure. Show output to user and stop if not OK.

---

## §7 Three Keys Configuration

> Triggered when §6 Check A is not OK, or any key fails verify.

Key 1 and Key 2 come from the same Tencent Cloud account. Key 3 comes from
whichever LLM provider the user already uses.

**Only the SDKAppID is collected in chat.** Every secret (SDKSecretKey,
SecretId / SecretKey, LLM API key) and the LLM URL / model are filled in by the
user directly in `.env`. Never ask the user to send any of them in the chat.

### §7.1 Keys

Use `interaction_lang` throughout. Run the steps in order — Steps 2 and 3 edit
`.env` while it still holds no secrets.

**Step 1 · Prepare `.env`.** Run the `.gitignore` check in §7.4 first, then:
```bash
cd "$TEMPLATE_ROOT" && (test -f .env || cp .env.example .env) && chmod 600 .env
```

**Step 2 · Collect the SDKAppID (chat).** Explain Key 1's purpose (table
below), point the user to the TRTC console (links below) → Create Application →
select **Conversational AI** type → choose region (doc: 69002), and ask them to
send the **SDKAppID** only. It must be all digits; write it to
`TRTC_SDK_APP_ID` in `.env`.

**Console links — copy VERBATIM, never strip or rebuild the query string:**

| Purpose | `interaction_lang == zh` (show both) | `interaction_lang == en` (show only this) |
|---|---|---|
| Key 1 · TRTC (SDKAppID + SDKSecretKey) | 国内站：https://console.cloud.tencent.com/trtc/app?utm_campaign=skill&_channel_track_key=lDTHxeje<br>海外站：https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy | https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy |
| Key 2 · Tencent Cloud API | 国内站：https://console.cloud.tencent.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5-%E5%9B%BD%E5%86%85&utm_campaign=skill&_channel_track_key=hTRQ0ctd<br>海外站：https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s | https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s |

For English users, never show the 国内站 links. For Chinese users, tell them
to use the same site for Key 1 and Key 2, and that the site must match the
region chosen in §7.1.1 (`ap-guangzhou` = 国内站, the other four = 海外站).

**Step 3 · Region.** Run §7.1.1 and write `TENCENT_CLOUD_REGION`.

**Step 4 · User fills in the rest.** Give the user the absolute path of
`$TEMPLATE_ROOT/.env`, the fields below with their purpose and where to get
them, and ask them to save the file and reply when done (e.g. "填好了" / "done").
Then go to §7.2.

| # | Key | Purpose — tell user this | Where to get it | Fields the user fills in `.env` |
|---|---|---|---|---|
| 1 | TRTC | Voice channel. SDKAppID identifies your TRTC application (already collected in Step 2); SDKSecretKey is used on the server to sign room-entry tokens. ⚠️ You need **SDKSecretKey** (server-side), not STSecretKey (client-side) — they look similar but are different. | Same application page in the Key 1 console link above | `TRTC_SDK_SECRET_KEY` |
| 2 | Tencent Cloud API | Control plane — used to call `StartAIConversation` and the other backend APIs. Same Tencent Cloud account as Key 1, no separate registration needed. | Key 2 console link above | `TENCENT_CLOUD_SECRET_ID` · `TENCENT_CLOUD_SECRET_KEY` |
| 3 | LLM | The AI "brain" — understands what the user says and generates replies. Any OpenAI-compatible provider works; use the one you already have. | That provider's console. URL / model examples are in the comments of `.env` and in `references/provider-config.md` | `LLM_API_KEY` · `LLM_API_URL` · `LLM_MODEL` |

Do not pick an LLM provider for the user. If they ask which to use, list the
options from `references/provider-config.md` without recommending a default.

### §7.1.1 Region Selection

`StartAIConversation` only supports 5 regions (per [API doc](https://trtc.io/document/64963)):

Present a single-choice question in `interaction_lang`:

- If `interaction_lang == zh` → show all 5 options:
  ```
  ap-guangzhou  (中国大陆)
  ap-singapore  (新加坡)
  ap-tokyo      (日韩)
  na-ashburn    (美东)
  na-siliconvalley (美西)
  ```
- If `interaction_lang == en` → show 4 options (omit `ap-guangzhou`):
  ```
  ap-singapore  (Southeast Asia / Singapore)
  ap-tokyo      (Northeast Asia / Tokyo)
  na-ashburn    (East US / Virginia)
  na-siliconvalley (West US / Silicon Valley)
  ```

Write `TENCENT_CLOUD_REGION=<selected>` to `.env`.

### §7.2 Verify

Run after the user says `.env` is filled in:
```bash
node "$TEMPLATE_ROOT/scripts/verify-credentials.mjs" --type all
```

Parse stdout JSON:
- Success: `{"ok":true,"type":"...","message":"..."}`
- Failure: `{"ok":false,"errors":[{"code":"E001","message":"..."}]}`
Read `errors[0].code` for the error code. Multiple errors may be present —
report every failing field at once, ask the user to fix them in `.env`, then
re-run.

### §7.3 Error Codes

| Code | Cause | Tell user |
|---|---|---|
| E000 | `.env` missing | "`.env` was not found — I'll recreate it from `.env.example`" (re-run §7.1 Step 1) |
| E001 | TRTC failed | "Check in `.env`: ① SDKAppID belongs to your account ② SDKSecretKey vs STSecretKey" |
| E002 | Tencent Cloud API failed | "Check in `.env`: ① SecretId/Key swapped ② Key disabled ③ STS not enabled" |
| E003 | LLM failed | "Check in `.env`: `LLM_API_KEY`, `LLM_API_URL` and `LLM_MODEL` must all be filled in and belong to the same provider" |
| E004 | Network unreachable | "Check proxy / firewall. The TRTC API host for your region must be reachable on :443 — `trtc.tencentcloudapi.com` for `ap-guangzhou`, `trtc.intl.tencentcloudapi.com` otherwise" |

### §7.4 Security Red Lines

**Handling the keys**
- Never ask for a secret in chat. Only the SDKAppID (not a secret) is
  collected there; the user types every secret into `.env` themselves.
- If the user pastes a secret into chat anyway, do not repeat it — ask them to
  put it in `.env` instead.
- Never pass keys as CLI args, and never read or print secret values from `.env`
- `chmod 600 "$TEMPLATE_ROOT/.env"` after creating it

**Defaults that are safe only on localhost.** The template ships two endpoints
that are deliberately open for local development. Both log a warning on every
startup. If the user binds the server to anything other than localhost — a LAN
address, a container, a tunnel, a cloud host — state these before proceeding:

| `.env` | Default | What the default means |
|---|---|---|
| `USERSIG_AUTH_TOKEN` | empty | `GET /userSig` is **unauthenticated**: anyone who can reach the port mints room credentials for any `userId`, billed to the user's account. Set it (`openssl rand -hex 32`) before exposing the port. |
| `WEBHOOK_SIGNING_SECRET` | empty | `/webhook/agent-events` **rejects every delivery** (fail-closed). Set the secret to receive events. Never set `WEBHOOK_ALLOW_UNSIGNED=true` on a public URL. |

- Never put `USERSIG_AUTH_TOKEN` in a `VITE_*` variable or anywhere in `web/` —
  Vite compiles those into the JS bundle, where they are world-readable.
- `USERSIG_EXPIRE_SECONDS` defaults to 7200 (2h). Do not raise it to "avoid
  re-fetching"; the client can simply ask for another signature.
- `template/.env` holds real credentials. Never copy it into the user's
  project, a snippet, a log, or a commit — only `.env.example` is shippable.
- **Confirm `.env` is ignored before writing any key into it.** The published
  package carries no `.gitignore` (npm strips that exact filename), so a
  landed template often has none. Run this in the directory that will hold
  the `.env`, and fix it before writing secrets:
  ```bash
  git rev-parse --is-inside-work-tree 2>/dev/null \
    && (git check-ignore -q .env && echo IGNORED || echo "NOT IGNORED — add .env to .gitignore first")
  ```

---

## Integration paths

See [integration paths](references/integration-paths.md) for the applicable steps, required inputs and checks.

## Quick reference

See [quick reference](references/quick-reference.md) for the applicable steps, required inputs and checks.

## §14 AI Tool Whitelist

### Allowed
```
node "$TEMPLATE_ROOT/scripts/verify-credentials.mjs" [--type trtc|tencent|llm|all]
node "$TEMPLATE_ROOT/scripts/switch-provider.mjs" --category X --to Y
cd "$TEMPLATE_ROOT" && (test -f .env || cp .env.example .env) && chmod 600 .env
cd "$TEMPLATE_ROOT" && pnpm install
cd "$TEMPLATE_ROOT" && bash start.sh --check
cd "$TEMPLATE_ROOT" && nohup bash start.sh > /tmp/voice-ai-starter.log 2>&1 &
sleep N && curl -sS http://localhost:3000/health
tail -50 /tmp/voice-ai-starter.log
lsof -ti :PORT -sTCP:LISTEN
chmod 600 "$TEMPLATE_ROOT/.env"
cp -R "$TEMPLATE_ROOT/server" "$PROJECT_ROOT/voice-ai-server"
find "$PWD" -maxdepth 5 -name SKILL.md -path '*voice-ai-starter*'
```

### Forbidden
```
Keys as CLI args (history leak)
cat "$TEMPLATE_ROOT/.env" (exposure risk)
git add/commit without user consent
Bare relative paths without cd "$TEMPLATE_ROOT"
```

### File Write Whitelist
```
$TEMPLATE_ROOT/.env
/tmp/voice-ai-starter.log
$PROJECT_ROOT/voice-ai-server/   (Path B only)
```

---

## §15 Design Standards (Path A UI Only)

UI style rules live with the code: `template/AGENTS.md` §D item 4 and the
header of `web/src/styles/tokens.css`; `pnpm --filter web test` enforces them.

---

> Full API reference: https://trtc.io/llms/conversational-ai.txt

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
