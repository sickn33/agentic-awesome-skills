# Local history and external diagnostics

The bundled scripts provide audio preparation, captions, project preferences
and recipes. The external HyperFrames CLI owns the resolver, provider logic,
model setup, project history and global cache. Its behavior may differ by
version. Keep the approved settings in [the main guide](../SKILL.md).
Review [provider setup](setup-providers.md) before calling another tool.

## Local history

After authorization to inspect both project and isolated home, the resolver's
`--stats` can summarize recent activity. `--days 7` limits timestamped entries.
Treat the output as confidential because it can contain prompt text, failed
queries and records from other work. Check cache scope even for local use.

## Privacy

The bundled `scripts/lib/telemetry.mjs` sends no usage events by default.
Keep `MEDIA_USE_TELEMETRY` unset. Even with explicit opt-in, an environment
opt-out, CI or development mode, disabled shared config or invalid shared
config blocks these events. The sender uses a random per-process ID. It
marks the event IP field null but the receiving service can still see the
network address. See [event scope](telemetry-dashboard.md).

External programs have separate telemetry and update settings. The adapter
requests that the external CLI disable telemetry. Verify this separately for
the installed version and use network isolation where required. Provider
requests still expose account and request metadata and can be billed even
when usage tracking is disabled.
