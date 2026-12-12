# trtc-voice-ai-starter — integration paths

Upstream implementation notes for a separately configured Tencent RTC environment. The catalog does not include runtime helpers. Review any proposed commands and obtain authorization before making changes.

## §8 Path A · Quick Start

> Reached after user selected **Quick Start** in §5.

**Step 1 · Keys** — §6 Check A; if MISSING → §7.

**Step 2 · Install** — `cd "$TEMPLATE_ROOT" && pnpm install` (first run ~30s)

**Step 3 · Localize defaults to `interaction_lang`**

| `interaction_lang` | `STT_LANGUAGE` | `AGENT_GREETING` | `TTS_VOICE_ID` |
|---|---|---|---|
| `zh` | `zh` | `你好，我能帮你做什么？` | `female-kefu-xiaoyue` (Chinese female) |
| `en` | `en` | `Hello, how can I help you today?` | `v-female-p9Xy7Q1L` (English female) |

Write to `.env` if still at `.env.example` defaults. Ask before overwriting custom values.

**Step 4 · Start**
```bash
cd "$TEMPLATE_ROOT" && nohup bash start.sh > /tmp/voice-ai-starter.log 2>&1 &
sleep 6 && curl -sS http://localhost:3000/health
```
Expected: `{"status":"ok","timestamp":"...","env":{"trtc":"ok","tencent":"ok","llm":"ok"}}`
Retry with 20s if refused. Still fails → `tail -50 /tmp/voice-ai-starter.log`

**Step 5 · Hand off URLs**
```
· Demo:    http://localhost:5173
· Swagger: http://localhost:3000/docs
· Health:  http://localhost:3000/health
```
Stop: `lsof -ti :3000 -sTCP:LISTEN | xargs kill && lsof -ti :5173 -sTCP:LISTEN | xargs kill`

**Step 6 · Discovery guidance** (append to Step 5, in `interaction_lang`)

Tell user they can ask the AI assistant to:
- Switch TTS provider / support a different language
- Switch LLM provider

Both are `.env`-only changes. Do not offer code changes (new endpoints, UI
changes) here — Quick Start only edits `.env`; see §11 if the user asks.

---

## §9 Path B · Integrate into My System

**Step 1** — Confirm `PROJECT_ROOT` (default: workspace root).

**Step 2** — §7 three keys.

**Step 3** — Deliver server code. Ask preference:
  - (a) Copy `$TEMPLATE_ROOT/server/` → `$PROJECT_ROOT/voice-ai-server/`
  - (b) Output 8-endpoint implementations as inline code snippets

Either way, the keys end up in a `.env` inside **the user's own git repo**.
Before writing it, verify it is ignored there — the template's own
`.gitignore` is not published, so do not assume one exists:
```bash
cd "$PROJECT_ROOT" && (git check-ignore -q voice-ai-server/.env \
  && echo IGNORED || echo "NOT IGNORED — append 'voice-ai-server/.env' to .gitignore")
```
If it is not ignored, append the rule and re-check before writing any key.

**Step 3.5 · Security preamble — MANDATORY, state all four before Step 4.**

The template's defaults are tuned for a localhost demo. Path B means this code
goes into a real system, so these four are not optional advice — deliver them
with the code, in `interaction_lang`:

1. **`GET /userSig` must not be copied as-is.** It accepts `userId` as a query
   parameter, so any caller can request credentials for any identity. In the
   user's system, derive `userId` from their existing authenticated session and
   delete the parameter. `USERSIG_AUTH_TOKEN` is a stopgap for
   server-to-server calls, not a substitute for this.
2. **Keep `USERSIG_EXPIRE_SECONDS` short** (default 7200). A UserSig is a
   bearer token for a TRTC identity.
3. **`WEBHOOK_SIGNING_SECRET` must match the key configured in the TRTC
   console** (up to 32 chars, letters and digits). The signature contract is
   `Sign: base64(hmac-sha256(key, raw body))` —
   [doc 68331](https://trtc.io/document/68331), verified against the test
   vector published there. Two things matter when porting it: the raw body
   must be used **unmodified** (Tencent sends tab-indented JSON;
   re-serialising it breaks the HMAC), and handlers must be **idempotent** —
   Tencent retries immediately, then every 10s for up to a minute, and expects
   a response within 5 seconds. Never use `WEBHOOK_ALLOW_UNSIGNED=true`
   outside localhost.
4. **Keep the override allow-list** (`config/overrides.ts`). The three
   `*Overrides` objects on `POST /agent/start` reach the Tencent API directly;
   without the allow-list a caller can supply its own `APIKey` / `APIUrl` and
   redirect the agent's LLM or TTS traffic while the user pays for the task.

Also tell the user that **CORS is hardcoded to `http://localhost:5173`**
(`server/src/index.ts`) and must be changed to their own origin.

**Step 4** — Output React integration snippets covering: userSig fetch → TRTC room join (`trtc-sdk-v5`) → `POST /agent/start` → `onCustomMessage` subscription (Status/Subtitle/Metric/Error) → `POST /agent/stop`.

**Step 5** — Webhook guidance: ngrok for local dev; register URL in TRTC console.

**Verified** when: `GET /health` returns 3 green LEDs + `POST /agent/start` returns `taskId`.

---

## §10 Provider and Language Switching

When the user wants to switch LLM / STT / TTS provider, **or change the language
the user speaks** (a *language change*, e.g. "能不能识别日语"):

1. Identify the change: provider switch (`category` llm / stt / tts) or language change, and the target
2. Look up required `.env` keys and values in `references/provider-config.md`
3. Check which keys are missing from `.env` — ask the user to fill secrets in
   `.env` themselves (§7.4); non-secret values (URL, model, provider name) you
   may write directly
4. Write the non-secret values to `.env`
5. Restart server: run the Stop command from §8 Step 5, then §8 Step 4 (start + health check)
6. If an agent session is active: `POST /agent/stop` → `POST /agent/start`
7. Confirm to user

For a language change, edit `.env` directly (`switch-provider.mjs` only handles
provider switches); steps 3–4 also cover `AGENT_GREETING`, and the user must be
told about the TTS voice fallback — `references/provider-config.md` § Changing
the recognition language lists exactly what to write and what to warn about.

> Full per-provider key reference: `$SKILL_ROOT/references/provider-config.md`

---

## §11 Extension Capability Routing

When the user asks about a capability outside the main path — bot status
polling, standalone STT / TTS, custom context or memory, custom TTS engine,
bilingual subtitles / translation, barge-in tuning, or any change to the
template's code (new backend endpoint, UI change) — read
`$SKILL_ROOT/references/extensions.md` and follow it. In Path A, never write
`server/src/` or `web/src/` (§14); that file says what to deliver instead.

Multi-party meeting transcription is out of scope: read
`../trtc-ai-realtime-interpreter/SKILL.md` and execute it (path relative to
this skill, as in §5).

---
