---
name: "roblox-networking"
description: "Roblox client-server networking and anti-exploit: RemoteEvent and RemoteFunction contracts, server authority, rate limits, hit validation and replication."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/other-engines/roblox-networking/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Roblox networking

## When to Use

Roblox client-server networking and anti-exploit: RemoteEvent and RemoteFunction contracts, server authority, rate limits, hit validation and replication. Use when a remote trusts the client, exploiters spam remotes or gain items, or hits register wrongly. Not for Luau basics (`roblox-luau`), saving (`roblox-datastores`) or force and raycast APIs (`roblox-physics`).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/other-engines/roblox-networking/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/other-engines/roblox-networking). Match the project’s engine version. Test the smallest playable case before integrating.

The server decides authoritative state; clients send input or intent. This skill owns the request
contract across that boundary: what is sent, who validates it, who receives the result, and how it
is tested with more than one client.

## Workflow

1. **Inventory the existing protocol.** Find every remote and both endpoints before adding one:
   `rg -n "OnServerEvent|OnServerInvoke|OnClientEvent|InvokeClient|FireAllClients" src`
   (or the Studio MCP `script_grep` tool). For each, note direction, sender, payload, frequency,
   validation, and consumers. Reuse the canonical remote folder; a duplicate remote created because
   discovery was skipped usually means two handlers apply the same action.
2. **Classify each message.** Client request, server fact, or ephemeral cosmetic sample. Pick
   reliable event, unreliable event, or request/response from that, not from convenience.
3. **Minimize the payload.** Send stable IDs and intent. Never send a price, damage, ownership
   result, arbitrary path, or any outcome the server can derive.
4. **Validate in layers, cheapest first.** Rate budget, type/shape/finiteness, allowlisted value,
   Instance class and ancestry, player permission and state, distance or line of sight, cooldown.
   Only then do expensive work.
5. **Apply on the server.** The server resolves targets and mutates health, inventory, currency,
   cooldowns, and progression. Client checks are UX only.
6. **Replicate narrowly.** `FireClient` for private or local facts; broadcast only shared facts.
   Replicated properties are already a state channel, so do not mirror them through remotes.
7. **Handle time and lifecycle.** Requests arrive after death, respawn, streaming changes, or
   disconnect. Resolve the current character during handling and clear per-player tables on
   `PlayerRemoving`.
8. **Run the abuse matrix and capture Output from every side.** With the Studio MCP server
   connected (`list_roblox_studios` returns a place), start play with `start_stop_play`, drive the
   pure validator from `execute_luau` on the `Server` datamodel with valid, malformed, NaN, wrong
   Instance and burst inputs, then read `get_console_output`. `start_stop_play` is one solo client,
   so for targeted versus broadcast delivery and two-player cases ask the user to run Server &
   Clients with two clients and paste the server and both client Output panes. Report each case as
   executed, prepared but not run, or unverified.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choose the transport · Pattern: validate before resolving gameplay · Pattern: token bucket at the boundary
