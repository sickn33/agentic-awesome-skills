---
name: genie-4-live-world
description: "Build or migrate interactive Genie 4 worlds using Live Interactions, scoped browser tokens, WebRTC or WebSocket, keyboard controls and explicit session shutdown."
risk: critical
source: https://github.com/google-gemini/gemini-skills/tree/bbd8ac6900c05d8abd9f83627a1b9b31b2248ec9/skills/genie-4-live-world
source_repo: google-gemini/gemini-skills
source_type: official
license: Apache-2.0
license_source: https://github.com/google-gemini/gemini-skills/blob/bbd8ac6900c05d8abd9f83627a1b9b31b2248ec9/LICENSE
date_added: "2026-12-16"
---

# Genie 4 live worlds

Adapted by AAS from Google Gemini Skills under [Apache 2.0](LICENSE). AAS condenses the SDK examples into a session workflow, adds cost controls and retains the wire examples.

## When to Use

Use for interactive environments controlled by a player or when migrating a prototype from raw sockets to Live Interactions. For prerecorded clips use `gemini-omni-flash-api`. For conversational audio see `gemini-live-api-dev`.

## Prerequisites and safety

Treat every real session as paid. Before creating an interaction, verify account eligibility, SDK compatibility, pricing and session limits in the [model guide](https://aistudio.google.com/docs/models/genie-4.md). Obtain approval for the project, time and spend caps, prompts and any reference image sent to Google. Start with a local mock. Stop if the authorized budget cannot be enforced.

## Connect and control a session

1. On an authenticated, rate-limited backend, use the Google GenAI SDK with `models/genie-4` and the upstream `v1beta` API. Keep the project key in server-side secret storage. Bind the interaction ID to the requesting user and schedule a server-side deadline immediately after creation.
2. For browsers, mint an interaction-scoped token with `interactions.authTokens.create`. Return it only to that user over HTTPS with caching disabled. Pass it as the client API key. Redact tokens and handshake URLs from logs. Cancel the interaction if token issuance fails.
3. Use `interactions.connect` with WebRTC for browser media or WebSocket for backend processing. Attach the video and audio tracks and start one receive loop. In Python the corresponding asynchronous client uses `client.aio.interactions`.
4. Send setup once, then accept controls. On exit, release held keys and complete the session. Use the existing receive loop to confirm terminal state with a bounded timeout. On failure, reconcile or cancel from the backend. A disconnected browser can leave a billable interaction active.

## Examples

For a text-only walkthrough, omit the entire reference image field below. The base64 value is illustrative. In a mock transport, assert that setup precedes movement, a held key gets a matching release on blur, and completion is acknowledged before reporting success.

## Wire Protocol & Controls Reference

### 1. `world_setup` (Mandatory First Client Event)

Send one `world_setup` event immediately after connecting, containing `world_prompt` (a `{"text": "..."}` `WorldPromptContent` block or plain string — do **not** include `"type"`), a **top-level** `reference_image` (`16:9` landscape recommended, `{"mime_type": "...", "data": "..."}` — do **not** include `"type"`; sibling of `world_prompt`, **never** nested inside `world_prompt`), or both:

```json
{
  "event_type": "world_setup",
  "world_prompt": {
    "text": "First-person walk through a lantern-lit Kyoto alley in light rain. Audio: footsteps on wet stone, rain pattering on wooden eaves."
  },
  "reference_image": {
    "mime_type": "image/jpeg",
    "data": "<base64-encoded-16x9-image>"
  }
}
```

- **Prompting guidelines**: Prefer **first-person walking perspectives** (much stabler than third-person cameras or high-speed vehicle driving) and specify concrete **physical contact Foley audio** (footsteps on gravel/stone, water lapping, ceramic clinks, rustling leaves) rather than musical soundtracks or continuous engine drones.

### 2. `user_action` (Real-Time Controls)

```json
{
  "event_type": "user_action",
  "action": "key_down",
  "input": "key_w"
}
```

| Field | Allowed Values | Behavior |
| :--- | :--- | :--- |
| `action` | `"key_down"`, `"key_up"`, `"key_click"` | `"key_down"` holds the input active until a matching `"key_up"`. `"key_click"` triggers a discrete tap. Always ignore `KeyboardEvent.repeat` and emit `"key_up"` for held keys on window `blur`. |
| `input` | `"key_w"`, `"key_a"`, `"key_s"`, `"key_d"`, `"arrow_up"`, `"arrow_down"`, `"arrow_left"`, `"arrow_right"`, `"key_e"`, `"space"` | `key_w/a/s/d` and `arrow_*` drive primary movement and camera navigation (`"key_e"` and `"space"` are also accepted by the `UserActionInput` schema; for custom world actions such as toggling weather or interacting with scene props, bind keys on the client to send a short `input` text event via `session.send(...)`). |

### 3. Mid-Session `input` Steering & Dialogue

Send a plain string (`await conn.send("...")` / `await session.send("...")`) or explicit `input` event to mutate weather, lighting, hazards, or NPC speech mid-stream:

```json
{
  "event_type": "input",
  "content": [
    {
      "type": "text",
      "text": "A wooden shop door opens ahead and a merchant waves, saying \"Come in out of the rain!\""
    }
  ]
}
```

### 4. Connection Lifecycle & Errors

| Method / Exception | Purpose |
| :--- | :--- |
| `await conn.complete()` / `await session.complete()` | Sends `interaction.complete`, persists final state, and **stops video token billing**. Drain `receive()` until `interaction.completed`. |
| `await conn.cancel()` / `await session.cancel()` | Aborts the active interaction immediately (`interaction.cancel`). |
| `await conn.detach()` / `session.detach()` | Sends `interaction.disconnect` and closes the local transport **without** ending the server-side interaction (`close()` does not exist). |
| `APIWebSocketError` / `APIWebRTCError` | Subclasses of `APIConnectionError` carrying `close_code` / `closeCode`, `http_status` / `httpStatus`, and `server_code` / `serverCode`. Only **one** `receive()` iterator may be active per connection at a time. |


## Limitations

The pinned protocol does not support resuming completed worlds, microphone input, function calling or structured output. Check current SDK field names before translating wire JSON to typed objects. Latency affects responsiveness. Report unconfirmed shutdown and any possible continuing charges immediately.
