# Reviewing the bundled diagnostics

Keep usage telemetry off. This reference describes the opt-in adapter in
`scripts/lib/telemetry.mjs`. It does not configure a dashboard or authorize
collection. Inspect only data the user has permission to analyze.

## Scope

`MEDIA_USE_TELEMETRY=1` is a dedicated opt-in. The adapter honors
`HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`, CI, development mode and
shared `telemetryEnabled: false`. If allowed, it sends a timestamp, event,
surface, random per-process ID and allowed fields to PostHog. Network
addresses remain visible to the service. No persistent install ID or
cross-surface identity linkage is available from this adapter.

| Bundled event | Allowed detail |
| --- | --- |
| `media_use_transcribe` | Local engine |
| `media_use_duck` | Sequential flag |
| `media_use_transcript_cut` | Plan or encode and four edit-option flags |

The adapter also recognizes a restricted `media_use_resolve` type field.
The resolver wrapper delegates to a separate CLI with telemetry disabled
in its environment. Do not infer CLI coverage, identity, user counts,
provider success rates or consent for other products from these events.
Where reporting is authorized, label counts as observed operations. Omit
small groups and private prompts from shared reports.
