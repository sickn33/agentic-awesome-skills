---
name: "steam-publish"
description: "Publishes or updates a game on Steam with Steamworks and SteamPipe: depots, app_build .vdf scripts, steamcmd uploads, beta branches, SetLive, store review and Coming Soon."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/steam-publish/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Steam Publish (Steamworks + SteamPipe)

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/steam-publish/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/steam-publish). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Take a finished build to a live Steam store page. Two tracks run in parallel and both must be
approved before release: the **store page** (presence) and the **build** (SteamPipe upload plus
the Game Build checklist). The agent writes and checks the build scripts and drives steamcmd;
the partner-site steps are the user's, so ask for them and for the IDs they produce. Deep
build-script, CI and troubleshooting detail lives in [`references/steampipe-build-scripts.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/steam-publish/references/steampipe-build-scripts.md).
Fees, waiting periods and review times are in Version notes at the end.

## When to use

- Setting up a Steam app, configuring depots and packages, writing `app_build_*.vdf` /
  `depot_build_*.vdf`, uploading with steamcmd, managing beta branches, getting through store
  and build review, and releasing or updating a Steam title.
- Project signals: `steam_appid.txt`, a Steamworks SDK `tools/ContentBuilder/` folder,
  `*.vdf` build scripts, steamcmd in CI.

**Not for:** itch.io (use `itch-publish`); pricing strategy, tax or legal advice (point the
user at the Steamworks docs and their own advisers).

**Steamworks SDK integration is out of scope.** For `SteamAPI_Init`, achievements, stats,
Steam Input, overlay, Cloud, lobbies or networking in game code, read Valve's
[Steamworks API overview](https://partner.steamgames.com/doc/sdk/api) and use the engine's
binding: [GodotSteam](https://godotsteam.com/) for Godot,
[Steamworks.NET](https://steamworks.github.io/) or Facepunch.Steamworks for Unity and C#, or
Unreal's Online Subsystem Steam plugin. This skill only uses the SDK's `tools/ContentBuilder`.

## One-time setup (the user does these)

1. **Partner account and Steam Direct fee.** Ask the user to finish onboarding (legal identity,
   bank, tax) and pay the per-app fee, then report the **App ID**. Tax verification and, for a
   first few titles, a waiting period between paying and releasing both run in calendar time,
   so the fee should be paid well before the launch date (numbers in Version notes).
2. **A dedicated build account.** Ask the user to create a separate Steam account in the
   partner group with only **Edit App Metadata** and **Publish App Changes To Steam**. Posting
   Coming Soon and releasing also need **Manage pricing and discounts**, which the build account
   can do without. After release, setting a build live on `default` sends a confirmation to the
   account's Steam Mobile Authenticator or phone, so the account that does it needs one.
3. **Steamworks SDK** on the upload machine. Only `tools/ContentBuilder/` is used: `builder*/`
   holds steamcmd per OS, `content/` the files players get, `scripts/` the `.vdf` files,
   `output/` logs and the chunk cache.

Never commit the account password or steamcmd's `config.vdf` login token. The reference has
the supported CI token workflow.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Workflow · Patterns · Verify
