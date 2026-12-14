# trtc-voice-ai-starter — quick reference

Upstream implementation notes for a separately configured Tencent RTC environment. The catalog does not include runtime helpers. Review any proposed commands and obtain authorization before making changes.

## §12 Quick Reference

### Table 1 · Backend Endpoints
```
GET  /userSig?userId=X      → UserSig
POST /agent/start           → StartAIConversation  (64963)
POST /agent/stop            → StopAIConversation   (65296)
POST /agent/control         → ControlAIConversation(64965)
POST /agent/update          → UpdateAIConversation (64962)
POST /transcription/start   → StartAITranscription (79873)
POST /transcription/stop    → StopAITranscription
POST /webhook/agent-events  → Server Webhook       (68331)
GET  /health                → Health check
```

### Table 2 · Client Callbacks (TRTC onCustomMessage, cmdID=1)
```
type 10000  SubtitleCallback  doc 68333  payload: {text: string, end: bool}
type 10001  StatusCallback    doc 68332  payload: {state: 1=listening 2=thinking 3=speaking 4=interrupted}
            MetricCallback    doc 68334  LLM / TTS / STT latency per turn
            ErrorCallback     doc 68335  bot-side errors
```
Client → bot (cmdID=2): type 20000 = push text · type 20001 = interrupt signal

### Table 3 · Default Config (verified against working implementation)
```json
{
  "STTConfig": {
    "Language": "en",
    "VadLevel": 3,
    "VadSilenceTime": 1000
  },
  "LLMConfig": {
    "LLMType": "openai",
    "Model": "${LLM_MODEL}",
    "APIUrl": "${LLM_API_URL}",
    "APIKey": "${LLM_API_KEY}",
    "Streaming": true,
    "History": 20,
    "Temperature": 0.4
  },
  "TTSConfig": {
    "TTSType": "flow",
    "Model": "flow_01_turbo",
    "VoiceId": "v-female-p9Xy7Q1L",
    "Speed": 1.0,
    "Volume": 1.0,
    "Pitch": 0,
    "Language": "en"
  }
}
```
Detailed config docs: 69592 (STT) · 68338 (LLM) · 68340 (TTS) · 79682 (flow TTS voices)

### Table 4 · .env Key Names
```
TRTC_SDK_APP_ID              TRTC_SDK_SECRET_KEY
TENCENT_CLOUD_SECRET_ID      TENCENT_CLOUD_SECRET_KEY
TENCENT_CLOUD_REGION         (one of 5 values — selected via §7.1.1)
TENCENT_CLOUD_ENDPOINT       (optional; derived from region if unset)
LLM_API_KEY                  LLM_API_URL
LLM_MODEL                    (no default — user's own provider)
STT_PROVIDER                 STT_LANGUAGE
TTS_PROVIDER                 TTS_VOICE_ID
AGENT_GREETING               AGENT_SYSTEM_PROMPT
```
Security-relevant (see §7.4 — defaults are localhost-only):
```
USERSIG_EXPIRE_SECONDS       (default 7200 = 2h, max 86400)
USERSIG_AUTH_TOKEN           (empty = /userSig is unauthenticated)
WEBHOOK_SIGNING_SECRET       (empty = all deliveries rejected)
WEBHOOK_ALLOW_UNSIGNED       (default false; localhost testing only)
WEBHOOK_LOG_MAX_BYTES        (default 10485760 = 10 MB)
```

Error codes → see §7.3 for full table and AI response templates.

---

## §13 Common Issues

| Issue | Solution |
|---|---|
| Port 3000 / 5173 occupied | `lsof -ti :PORT -sTCP:LISTEN \| xargs kill` |
| pnpm not found | `npm install -g pnpm` |
| LLM API error | Check `LLM_API_URL` matches provider endpoint and `LLM_API_KEY` is valid |
| No audio from bot | `TTS_VOICE_ID` is not valid for the current `TTS_PROVIDER`, or (providers other than flow/azure) the voice does not speak `STT_LANGUAGE` — see `references/provider-config.md` § Changing the recognition language |
| `/agent/start` → 400 `TTS_VOICE_ID_REQUIRED` | `TTS_PROVIDER` needs its own voice and `TTS_VOICE_ID` is unset or still a Flow ID. Ask the user for a voice from that provider's library, write it, restart (§10 step 5) |
| Speech recognized as the wrong language, or not at all | `STT_LANGUAGE` is not one of the 28 codes the Tencent engine accepts, or `.env` was edited without restarting — `tsx watch` does not reload it. See `references/provider-config.md` § Changing the recognition language |
| Bilingual subtitles not showing | Set `AGENT_LANGUAGE` and `BILINGUAL_TARGET_LANG` in `.env`, then call `POST /transcription/start` (see `references/extensions.md` § Bilingual Subtitles) |
| Webhook events not arriving | ① Is `WEBHOOK_SIGNING_SECRET` set, and does it match the console key exactly? Empty = every delivery rejected by design (§7.4). ② Check the server log: `"reason":"missing_signature"` means the `Sign` header was absent, `"bad_signature"` means the key differs or the body was modified in transit by a proxy. ③ Use ngrok for local dev; register the URL in the TRTC console |
| `GET /userSig` returns 401 | `USERSIG_AUTH_TOKEN` is set, so the caller must send `Authorization: Bearer <token>`. The web demo deliberately does not send it — unset the variable for local use (§7.4) |
| `POST /agent/start` returns 400 `roomId must match pattern` | `roomId` must be a numeric string, 1–4294967294 (`RoomIdType: 0`). The string room `"123"` and the numeric room `123` are different rooms in TRTC |
| `POST /agent/start` returns 400 `must NOT have additional properties` | Unknown body fields are rejected, not ignored — check for a typo in the field name |
| Agent voice/prompt override silently ignored | Credential and endpoint fields (`APIKey`, `APIUrl`, `TTSType`, …) are stripped from `*Overrides` by design; the server logs `"rejected":[...]`. Change them in `.env` instead |
| Authentication error from the Tencent API | `TENCENT_CLOUD_REGION` must match the site your account is on — `ap-guangzhou` is the China site, the other four are international. The endpoint is derived from it |

---
