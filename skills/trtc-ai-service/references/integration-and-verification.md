# trtc-ai-service — integration and verification

Upstream implementation notes for a separately configured Tencent RTC environment. The catalog does not include runtime helpers. Review any proposed commands and obtain authorization before making changes.

## 6. Path A: Quick Start

> User selected A in §4.
> Default artifact: **Voice Customer Service UI** (TRTC real connection, FAQ silent RAG, handoff queue animation + simulated connection, product/order business panel).
> Substitute `$SKILL_ROOT` in all commands with absolute paths before execution.

---

> **AI guidance text** (Path A entry point):
> Alright, going with the Quick Start path! I'll set up the entire customer service system for you. You don't need to do anything — just wait a moment.
>
> This path will automatically install the following capabilities:
> - **Conversation capability**: The agent can actually understand what you say and respond (because real AI keys are configured)
> - **Human handoff**: You'll see the handoff flow and UI (using demo data)
> - **Knowledge base**: You'll see KB search results in action (using demo documents)
> - **Session summary**: Default-installed in Path A — when a handoff ticket is created, an LLM-generated summary of the conversation is written into the ticket Description so agents see the context immediately
>
> Once set up, you'll open your browser and see a full customer service chat interface and a ticket management dashboard.

---

### 6.0 Deployment Parameters (Adjustable)

| Parameter | Default | Description |
|---|---|---|
| Deployment directory | `$PROJECT_ROOT/ai-customer-service-demo/` | Where the demo UI lands (independent of the Skill folder, easy for later customization); use a different directory if the user requests it |
| Port | `3000` | If occupied or user specifies a different one: `bash "$SKILL_ROOT/start.sh" --port <N>`, then sync the port in all subsequent health checks / URLs |

---

### 6.1 Step Sequence (6 Steps)

**Step 1: Configure the Three Keys**
- Tool: `execute_command("test -f \"$SKILL_ROOT/capabilities/conversation-core/.env\" && echo OK || echo MISSING")`
- Returns OK → Proceed to Step 2
- Returns MISSING → Enter §5 Three-Keys sub-flow, then return to Step 2 when done

**Step 2: Assemble Capability Packages**

> **AI should tell the user**:
> Installing dependencies and assembling default capabilities — this should take about 30-60 seconds...

- Tool: `execute_command("cd \"$SKILL_ROOT\" && python3 scripts/add-capability.py knowledge-base human-handoff --apply --json")`
- Expected: JSON output with all `reports[*].errors == []`, no fatal `injection.error`
- Failure handling:
  - Circular dependency / version conflict → explain to user based on stderr output; stop
  - L2 (templates) → installed to templates directory; tell user where to manually inject
  - L3 (manual) → output the path `$SKILL_ROOT/auto_adapters/integration_templates/generic-frontend.md`

**Step 2.5: Post-Install Patch (Must Run)**
- Tool: `execute_command("cd \"$SKILL_ROOT\" && python3 scripts/post-install-patch.py")`
- Expected: returns `{"ok": true, ...}`
- This script does 3 things:
  - Fixes stale extension point injection errors
  - Appends recipe default capability config to `.env` (existing values untouched)
  - Verifies `server.py`'s `StaticFiles(html=True)`

**Step 3: UI Overlay (Must Run — Path A Exclusive) —— Default Voice Customer Service UI**
- Artifacts deployed to `$PROJECT_ROOT/ai-customer-service-demo/` (independent of Skill directory, easy for later edits)
- Tool (one command to create directory and copy):
  ```bash
  execute_command(
    "mkdir -p \"$PROJECT_ROOT\"/ai-customer-service-demo/admin && \
     cp \"$SKILL_ROOT\"/scenarios/customer-service/ui/voice-customer-service/{index.html,app.js,styles.css,data.js,mock-shop.json,tokens.css} \
        \"$PROJECT_ROOT\"/ai-customer-service-demo/ && \
     cp -R \"$SKILL_ROOT\"/scenarios/customer-service/ui/admin-board/. \
           \"$PROJECT_ROOT\"/ai-customer-service-demo/admin/ && \
     echo \"WEB_DEMO_DIR=$PROJECT_ROOT/ai-customer-service-demo\" >> \"$SKILL_ROOT\"/capabilities/conversation-core/.env"
  )
  ```
- Expected: `$PROJECT_ROOT/ai-customer-service-demo/` contains `index.html / app.js / styles.css / data.js / mock-shop.json / tokens.css` + `admin/` subdirectory, and `WEB_DEMO_DIR` is written to `.env`
- Failure handling: check that `$SKILL_ROOT/scenarios/customer-service/ui/voice-customer-service/` is intact

**Step 4: Proactively List business_contract** (enter §9)

**Step 5: Start the Demo**

> **AI should tell the user**:
> Starting the customer service system. The first launch needs to install some dependency packages and may take 30-60 seconds. Please wait...

- Tool: `execute_command("cd \"$SKILL_ROOT\" && nohup bash start.sh > /tmp/ai-cs-start.log 2>&1 &")`
- Tool: `execute_command("sleep 8 && curl -sS http://localhost:3000/api/v1/health")`
- First launch creates venv + runs pip install, **typically takes 30-60s**
  - If health check fails after sleep 8 → Tool: `execute_command("sleep 25 && curl -sS http://localhost:3000/api/v1/health")` try again
  - Still fails → `tail -80 /tmp/ai-cs-start.log` check for pip install errors / port conflicts
- Health check returns `{"status":"ok",...}` → Proceed to Step 6

**Step 6: Output Entry List + Trial Suggestions**

> **The AI should say**:
> All done! Your AI customer service agent is up and running. Open the following URLs in your browser to see it in action:

| Page | URL | Description |
|---|---|---|
| AI Voice Agent | http://localhost:3000 | (customer service chat interface) |
| Admin board | http://localhost:3000/static/admin/ | (ticket management dashboard) |
| API docs (Swagger) | http://localhost:3000/docs | (API documentation) |
| Health probe | http://localhost:3000/api/v1/health | (health check) |

```
Try saying / typing:
  · "How do I get a refund"        → AI replies; KB silently augments answer
  · "Talk to agent"                → handoff queue + 8s progress bar + simulated connect
  · Click any product / order card → auto-asks the AI about that item
```

> Note: The human handoff and knowledge base are using simulated data, so you won't see real business integration effects. If you want to connect to a real business system, you can start over and choose "B — Integrate into My System."

---

### 6.2 Don'ts

- ❌ Use bare relative paths to call scripts (must `cd "$SKILL_ROOT"` or use absolute paths — see §0)
- ❌ Skip .env check before assembling capability packages
- ❌ Pass any key via command-line arguments to scripts
- ❌ Modify `capabilities/*/src/core/` (this is the skeleton layer; do not touch)
- ❌ Skip Step 2.5 (not running post-install-patch.py leaves stale injection errors from add-capability → NameError on startup)
- ❌ Skip Step 3 (not running UI overlay leaves `/` at the conversation-core built-in voice self-check page → not the intended artifact)
- ❌ Say the admin board URL is `/admin/tickets` (**the correct path is `/static/admin/`**)
- ❌ Execute `git commit` / `git push` (unless the user explicitly requests it)
- ❌ Echo full key content in chat replies

---

## 7. Path B: Integrate into My System (Backend Capabilities Only)

> User selected B in §4.
> **Key positioning**: Integrate TRTC Conversational AI **backend capabilities** into the user's **existing project** (`PROJECT_ROOT`).
> - `conversation-core` is the core: must **end-to-end verify the voice conversation pipeline** (test until you can actually converse).
> - Other incremental capabilities (knowledge-base / human-handoff / session-summary / tool-calling):
>   Only deliver **interface specifications + mock implementations + sample code**. The user replaces them with their own systems as needed.
> - **This path NEVER generates any frontend UI** — the UI is the user's own frontend/backend responsibility.

---

> **AI guidance text** (Path B entry point — must explicitly state boundaries):
> Alright, going with the "Integrate into My System" path. This path will plug the AI customer service **backend capabilities** into your existing project.
>
> Here's what I'll do:
> - Install the voice conversation core (conversation-core) and run it end-to-end to confirm it can actually converse
> - For extra capabilities like knowledge base, human handoff, session summaries, etc., I'll only provide **interface specs + mock implementations + sample code**. You swap in your own real systems as needed
> - **I will not generate any web UI** — the UI is handled by your own project's frontend
>
> Now, let's walk through a few steps: first confirm your project, then pick capabilities, and finally choose the interaction mode for the agent.

---

### 7.1 Confirm Integration Target (PROJECT_ROOT & Tech Stack)

1. Confirm `PROJECT_ROOT` (default = current workspace root). If the user's project is in a subdirectory, have them specify it as `--target-project`.
2. Let the script auto-detect the project tech stack (no manual entry needed):
   ```bash
   cd "$SKILL_ROOT" && python3 scripts/add-capability.py --list --json
   ```
   Tech stack detection is triggered automatically by `--target-project` during Step 7.3 assembly (`stack_detector`).
   If auto-detection is inaccurate, override with `--tech-stack <react|vue|node|python|java|...>`.

### 7.2 Configure Three Keys
- Tool: `execute_command("test -f \"$SKILL_ROOT/capabilities/conversation-core/.env\" && echo OK || echo MISSING")`
- MISSING → Enter §5 to complete the three keys (voice core hard-depends on all three keys — all are mandatory).

### 7.3 Capability Selection (Optional Incremental Capabilities — Multi-Select)

> **The AI should say** (using `ask_followup_question` multi-select mode):
> Now let's decide what extra capabilities the agent should have. Besides the built-in voice conversation capability, you can add the following. You can pick multiple, or none at all. Without any extras, the agent will only have basic conversation ability.

| # | Capability Package | Description | What you'll get |
|---|---|---|---|
| 1 | Knowledge Base | FAQ / KB search | Upload a return policy PDF — the agent automatically answers "How do I return this?" |
| 2 | Human Handoff | Auto-escalate to a human when the bot can't handle it | Complex issues (complaints, refund disputes) are automatically routed to a human agent, with a ticket dashboard |
| 3 | Tool Calling | Let the agent query your system's data | Customer asks "Where's my order?" → agent queries your database and returns shipping status |
| 4 | Session Summary | Auto-generate a summary after each conversation | After each chat, a summary is written so you can review what the customer said and archive it |

```json
[{
  "id": "capabilities",
  "question": "Which additional capabilities do you need? (multi-select)",
  "options": [
    "① Knowledge Base — FAQ / KB search",
    "② Human Handoff — Escalate to human + ticket flow",
    "③ Tool Calling — Let AI call your business tools",
    "④ Session Summary — Auto-generate summaries after sessions",
    "(None — just basic conversation)"
  ],
  "multiSelect": true
}]
```

> Made your choice? Just tell me the numbers (e.g., "1, 2, 3" or "all").

**Assembly command** (renders incremental capability adapters / samples into the user's project):
```bash
cd "$SKILL_ROOT" && python3 scripts/add-capability.py <selected capabilities...> \
    --target-project "$PROJECT_ROOT" --apply --json
# If none selected, skip this command (only runs voice core)
```
- `--target-project` triggers `auto_adapters` three-tier fallback rendering:
  - L1: Based on detected tech stack, renders **room-entry components / backend proxy route examples** into `$PROJECT_ROOT`
  - L2: Renders to templates directory and lists TODOs
  - L3: Outputs generic integration guide for manual connection
- Parse the returned JSON and tell the user where the files landed

**Post-install patch (must run)**:
```bash
cd "$SKILL_ROOT" && python3 scripts/post-install-patch.py
```

### 7.4 I/O Modality Selection (Choose the Agent's "Communication Method")

> **The AI should say** (using `ask_followup_question` single-choice mode):
> Now let's decide the agent's "communication method" — how will your customer service agent interact with customers? Here are 4 options — **pick the one** that best fits your business:

| # | Modality | Plain Description | Best For |
|---|---|---|---|
| 1 | Text-only IM | Agent replies via text chat only | Web live chat, in-app messaging, WeChat customer service |
| 2 | Text + TTS | Agent replies in text, with text-to-speech read aloud to the customer | Need voice feedback but don't want a phone line — e.g., smart speakers, app voice assistants |
| 3 | Full Modality | Text and voice both available — the most complete interaction | High-end scenarios requiring both text and voice |
| 4 | Voice-only Call | Agent communicates only via voice call, no text interface | Call centers, 400-phone customer service, voice hotlines |

```json
[{
  "id": "modality",
  "question": "Which communication method?",
  "options": [
    "① Text-only IM — Chat via text",
    "② Text + TTS — Text replies + voice readout",
    "③ Full Modality — Both text and voice",
    "④ Voice-only Call — Voice call only"
  ],
  "multiSelect": false
}]
```

> Made your choice? Just tell me the number.

### 7.5 End-to-End Verification (Voice Core — No UI)

> Since no UI is provided, voice quality is verified by the user in their own frontend. The Skill-side acceptance criteria are as follows (all three passing = end-to-end verified):

1. **Health self-check**: `GET /api/v1/health` — three LEDs (tencent_cloud / trtc / llm) all green
2. **Control plane up**: `POST /api/v1/agent/start` returns `TaskId / SessionId` successfully
3. **Integration sample delivered**: Room-entry / control sample code rendered per the user's tech stack has landed in `$PROJECT_ROOT`

Start core:
```bash
cd "$SKILL_ROOT" && nohup bash start.sh > /tmp/ai-cs-start.log 2>&1 &
sleep 8 && curl -sS http://localhost:3000/api/v1/health
```

### 7.6 Final Deliverables

> **The AI should say**:
> Assembly complete! Your AI customer service backend capabilities are ready. Here's what has been delivered:

- `/api/v1/*` backend API contract (output in §9)
- Outbound contract checklist + mock descriptions + replacement guide for each incremental capability
- Integration sample code paths matching your tech stack
- Integration entry point: `/docs` (Swagger) after launch

> What you need to do next: hand the API checklist to your developers and have them follow the documentation to integrate the AI customer service capabilities into your website or app. If you run into issues during integration, come back anytime.

### 7.7 Don'ts (Path B)
- ❌ Generate any frontend UI / apply voice-customer-service / widget-floating UI (those are Path A only)
- ❌ Use bare relative paths to call scripts (see §0)
- ❌ Replace mock implementations with real business systems on behalf of the user (only provide specs + adapters; the user decides when to swap)
- ❌ Modify `capabilities/*/src/core/` skeleton layer

---

## 8. Capability Linking: Human Handoff ↔ Session Summary (Implemented)

> When **human-handoff and session-summary are both installed** they automatically link up — no extra configuration by the AI needed.
> In Path A, session-summary is **default-installed** (see `recipe.yaml` `install:`), so the linkage is active out of the box. In Path B it links up only if the user selected session-summary.

**Behavior**: When human-handoff **creates a ticket**, it best-effort triggers session-summary to generate an **LLM one-paragraph summary** of the conversation (from AI connect → handoff trigger) and writes it into the ticket's **`Description`** field. When an agent opens the ticket details on the dashboard, they **directly see** this conversation summary under "Conversation summary" — no separate "Session Summary" block, no manual "Generate Summary" click needed.

**Implementation notes (for maintainers)**:
- Linkage entry point: `capabilities/human-handoff/src/summary_link.py` (`attach_summary_to_ticket`)
- Summary generation: `capabilities/session-summary/src/summarizer.py` → `summarize_paragraph(record)` (LLM, uses `LLM_API_KEY` / `LLM_API_URL` / `LLM_MODEL`). Falls back to leaving the description unchanged if LLM is not configured or the session has no recorded turns.
- **Soft dependency**: Dynamically loads session-summary via conversation-core's `_capability_loader`; not installed / any exception → silently skip, **does not affect the main handoff flow**
- Dashboard rendering (Path A): `admin-board/app.js` renders the ticket `description` as "Conversation summary"; the legacy structured `session_summary` block has been removed
- The transcript is uploaded by the frontend right before `/handoff/request` via `POST /api/v1/summary/{session_id}/record`, so the recorder has the turns to summarize

> The LLM summary call runs synchronously inside the ticket-creation chain and may take a few seconds. This is acceptable because the Path A frontend fires `/handoff/request` **without awaiting** it (the handoff animation plays in parallel); the ticket `Description` is populated by the time the agent refreshes the board.

---

## 9. API Contract Alignment

> Trigger condition: mandatory after assembly is complete. Substitute `$SKILL_ROOT` in commands with absolute paths before execution.

### 9.1 List Outbound APIs for Current Capability Packages

Read `manifest.yaml.business_contract.external_apis` for each capability package.
**Only list entries where `direction == outbound`**, outputting in the following natural language format:

```
✓ Installed: conversation-core + knowledge-base + human-handoff.
This session uses mock / local implementations as demo data.

Our capability packages call the following external business APIs:

  1. POST   /tickets                      ← human-handoff ticket creation
  2. GET    /tickets/{ticket_id}          ← human-handoff ticket status query
  3. POST   /tickets/{ticket_id}/cancel   ← human-handoff ticket cancellation
  4. POST   /faq/search                   ← knowledge-base FAQ search
  5. GET    /faq                          ← knowledge-base FAQ list
  6. POST   /faq                          ← knowledge-base FAQ create/update
  7. DELETE /faq/{entry_id}               ← knowledge-base FAQ delete
```

> Path B reminder: The contract checklist is one of the **core deliverables** to the user. Even if the user chooses "run with mocks first," leave this checklist with them.

### 9.2 Ask the User

> **The AI should say**:
> Do you want to switch to a real ticketing / knowledge base system?
> - Connect to my own system and adapt the interfaces accordingly
> - Run with mock data for now: skip interface adaptation and start directly

Use `ask_followup_question` single-choice:
- Connect own system → Enter §9.3
- Run with mocks → Jump to §10 (do not change adapter config)

### 9.3 contract-adapt Flow

1. AI asks "Which capability package to align?" (multi-select: human-handoff / knowledge-base)
2. For each capability package:
   - AI asks "Paste your API description: ① curl command ② OpenAPI YAML file path"
   - After collecting, **write to temp files**:
     - curl → `write_to_file(/tmp/adapt_<cap>.curl.txt, <user's text>)`
     - OpenAPI → user already has a path; pass it directly
   - Tool: `execute_command("cd \"$SKILL_ROOT\" && python3 scripts/contract-adapt.py <cap> --curl-file /tmp/adapt_<cap>.curl.txt --json")`
     or `--openapi-file <path>`
3. Parse returned JSON:
   - `{"level":"L1","artifact":"<path>"}` → Tell the user "Generated user_custom.py — ready to enable"
   - `{"level":"L2","artifact":"<path>","todos":[...]}` → List TODOs for the user to fill in
   - `{"level":"L3","guide":"INTERFACE_ADAPT.md#section"}` → Have the user follow the documentation

### 9.4 Enable user_custom

`write_to_file` append the non-secret lines to `$SKILL_ROOT/capabilities/conversation-core/.env`; if a token is needed, leave `HH_REST_TOKEN=` empty and ask the user to fill it in themselves (§5.4):
```
HH_ADAPTER=user_custom         # or KB_ADAPTER=user_custom
HH_REST_BASE_URL=https://...
HH_REST_TOKEN=                 # if applicable — filled in by the user
```

---

## 10. Launch & Verification

> Default port is 3000. Adjust with `--port <N>` if needed. If port is changed, sync all URLs / health checks below.
> Substitute `$SKILL_ROOT` in commands with absolute paths before execution.

### 10.1 Launch
```bash
cd "$SKILL_ROOT" && nohup bash start.sh > /tmp/ai-cs-start.log 2>&1 &
# Custom port: cd "$SKILL_ROOT" && nohup bash start.sh --port 8080 > /tmp/ai-cs-start.log 2>&1 &
```

### 10.2 Health Self-Check (first launch needs ≥30s — pip install)
```bash
sleep 8 && curl -sS http://localhost:3000/api/v1/health
# If connection refused: wait longer
sleep 25 && curl -sS http://localhost:3000/api/v1/health
```
Expected: response contains `"status":"ok"`, three LEDs (tencent_cloud / trtc / llm) all ok.

### 10.3A Path A — All Green → Output Final Message
```
Setup complete. Open the following URLs:

  · AI Voice Agent     http://localhost:3000             (default)
  · Admin board        http://localhost:3000/static/admin/
  · API docs (Swagger) http://localhost:3000/docs
  · Health probe       http://localhost:3000/api/v1/health

To stop: lsof -ti :3000 -sTCP:LISTEN | xargs kill
```

> **Correct entry**: The admin dashboard path is `/static/admin/` (**not** `/admin/tickets` — that route does not exist).

### 10.3A.1 Path A — Advanced Configuration (Optional: switch STT / LLM / TTS models)

> The default Demo uses Tencent's in-house engines for STT / TTS and the LLM you configured in Key 3. If you want to switch to a different model provider — for example, to try a stronger LLM, support a different language via STT, or pick a different voice — this section walks you through the lowest-cost path.

**AI should say**:
> Your default demo is up and running 🎉. Before we call it done, would you like to take a look at advanced configuration? It's completely optional — your current setup works perfectly. But if you want to try a different voice, support another language, or swap to a different LLM, we can do it right now in just a few minutes.

**If user says no** → output the final wrap-up message (§10.3A.2 below) and end.

**If user says yes** → walk through the following three sections in order. Each is independent — the user can choose to skip any of them.

#### 10.3A.1.1 Switch STT (Speech-to-Text) model

STT turns the customer's voice into text for the LLM to understand. If you want to recognize a different language (the default is optimized for `zh` + `en`), Tencent offers a high-accuracy `bigmodel` engine with 30+ languages.

**AI should say**:
> Let's start with STT — the speech-to-text engine. Tencent's default is fine for Chinese and English. If you want to support more languages, switch to the `bigmodel` engine (doc: https://trtc.io/document/69592?product=conversationalai).
>
> Supported languages when `engine_model_type=bigmodel`: `zh` (Chinese), `en` (English), `yue` (Cantonese), `ar` (Arabic), `de` (German), `fr` (French), `es` (Spanish), `pt` (Portuguese), `id` (Indonesian), `it` (Italian), `ko` (Korean), `ru` (Russian), `th` (Thai), `vi` (Vietnamese), `ja` (Japanese), `tr` (Turkish), `hi` (Hindi), `ms` (Malay), `nl` (Dutch), `sv` (Swedish), `da` (Danish), `fi` (Finnish), `pl` (Polish), `cs` (Czech), `fil` (Filipino), `fa` (Persian), `el` (Greek), `ro` (Romanian), `hu` (Hungarian), `mk` (Macedonian).
> To switch STT engine, append these two lines to your `.env` and restart the service (no new keys needed):
> ```bash
> # STT engine — set engine_model_type=bigmodel to enable multi-language
> STT_ENGINE_MODEL_TYPE=bigmodel
> STT_ENGINE_LANGUAGE=zh   # pick from the table above
> ```
> Then restart: `lsof -ti :3000 -sTCP:LISTEN | xargs kill && cd "$SKILL_ROOT" && nohup bash start.sh > /tmp/ai-cs-start.log 2>&1 &`

#### 10.3A.1.2 Switch LLM (Language Model)

When changing providers, update the key, endpoint and model together. Verify the destination host, required streaming features, current prices and permissions first. Keep secrets in the local `.env` file.

| Provider | Key page | Model selection |
|----------|----------|-----------------|
| OpenAI | https://platform.openai.com/api-keys | Chat Completions model enabled for this project |
| Anthropic | https://console.anthropic.com/settings/keys | Claude model supported by the [OpenAI compatibility layer](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google AI | https://aistudio.google.com/apikey | Gemini text model available through the [OpenAI-compatible endpoint](https://ai.google.dev/gemini-api/docs/openai) |
| DeepSeek | https://platform.deepseek.com/api_keys | Enabled chat model |
| Together | https://api.together.ai/settings/api-keys | Exact hosted model ID |
| Groq | https://console.groq.com/keys | Exact hosted model ID |

For example, the following URL is for the Gemini OpenAI compatibility layer. Use the model key read by the installed demo and replace the placeholders locally.

```dotenv
LLM_API_KEY=<Google AI key>
LLM_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LLM_MODEL=<enabled Gemini chat model ID>
```

Restart only the demo process you control and run the credential check without printing any keys.

#### 10.3A.1.3 Switch TTS (Text-to-Speech) voice

TTS turns the LLM's text replies into voice. Tencent's default voices are good for most cases. If you want a different voice (e.g., a specific timbre, accent, or language), browse the TTS voice library.

**AI should say**:
> For TTS, browse the voice library: https://trtc.io/document/68340?product=conversationalai
>
> To switch TTS voice, add to `.env` and restart:
> ```bash
> TTS_VOICE_TYPE=Chinese_Female_Shuanger
> ```> 💡 **Tip**: If you want a non-Chinese voice, make sure you also set `STT_ENGINE_MODEL_TYPE=bigmodel` and `STT_ENGINE_LANGUAGE=<matching code>` in §10.3A.1.1, otherwise the customer's speech and the agent's voice will be in different languages.

### 10.3A.2 Path A — Final Wrap-up (After All Configuration Done)
```
All set! Your AI customer service agent is fully configured and running. 🎉

Quick recap of what you have:

  · AI Voice Agent     http://localhost:3000             (default)
  · Admin board        http://localhost:3000/static/admin/
  · API docs (Swagger) http://localhost:3000/docs
  · Health probe       http://localhost:3000/api/v1/health

You can switch STT / LLM / TTS models at any time by editing `.env` and restarting. Have fun! 🚀

To stop: lsof -ti :3000 -sTCP:LISTEN | xargs kill
```

### 10.3B Path B — Verification → Output Final Message (No UI)
```
Backend capabilities integrated. Verification:

  · Health probe       http://localhost:3000/api/v1/health   (3 LEDs green)
  · Control-plane      POST /api/v1/agent/start  → returns TaskId / SessionId
  · API docs (Swagger) http://localhost:3000/docs            (integration entry point)

Delivered to your project ($PROJECT_ROOT):
  · Integration sample code (room entry / control), invocation order: get_config → enter room → agent/start → agent/control → agent/stop
  · Outbound contract checklist + mock descriptions for each incremental capability (swap with your real system as needed)

UI is implemented by your own frontend. Verify voice quality from your frontend after entering a room.
To stop: lsof -ti :3000 -sTCP:LISTEN | xargs kill
```

---
