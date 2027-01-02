# roblox-luau

## Where code runs

| Container | Runs | Use for |
|---|---|---|
| `ServerScriptService` | server `Script`s | authoritative logic; never replicated |
| `ServerStorage` | not run; server-only storage | assets and data clients must not see |
| `ReplicatedStorage` | `Script` with `RunContext = Client` runs here on clients | remotes, shared modules and assets |
| `StarterPlayerScripts` | `LocalScript`, once per player | persistent client systems |
| `StarterCharacterScripts` | `LocalScript`, once per character | per-character client logic |
| `StarterGui` | `LocalScript` in UI, cloned to `PlayerGui` | UI behavior |

A `LocalScript` in `Workspace` (outside the player's character) or `ServerScriptService` never runs.
A `Script` with `RunContext = Client` inside a `Starter*` container runs twice (the original and the
clone), so keep those in `ReplicatedStorage`.

## Patterns

### Server Script: per-player setup that also covers early joiners

```lua
-- ServerScriptService/Leaderboard.server.luau
local Players = game:GetService("Players")

local function onPlayerAdded(player: Player)
    local stats = Instance.new("Folder")
    stats.Name = "leaderstats"          -- this exact name shows on the default leaderboard
    local coins = Instance.new("IntValue")
    coins.Name = "Coins"
    coins.Parent = stats
    stats.Parent = player               -- parent last
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do  -- players who joined before this script connected
    task.spawn(onPlayerAdded, player)
end
```

### Connection owned by its object

```lua
local touchedOnce: {[Humanoid]: boolean} = {}
local connection = part.Touched:Connect(function(hit: BasePart)
    local humanoid = hit.Parent and hit.Parent:FindFirstChildOfClass("Humanoid")
    if not humanoid or touchedOnce[humanoid] then return end
    touchedOnce[humanoid] = true
    humanoid:TakeDamage(10)
    task.delay(1, function() touchedOnce[humanoid] = nil end)
end)
part.Destroying:Once(function() connection:Disconnect() end)
```

A single shared `debounce` boolean blocks every other player while one is touching; key it by the
thing being debounced.

### Basic remote mechanics

```lua
-- LocalScript: request only. The client can send anything.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local buyItem = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("BuyItem")
buyButton.Activated:Connect(function() buyItem:FireServer("sword") end)
```

```lua
-- Script: the server looks up the price and decides.
local PRICES = { sword = 100, shield = 75 }
buyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
    if type(itemId) ~= "string" then return end
    local price = PRICES[itemId]
    local leaderstats = player:FindFirstChild("leaderstats")
    local coins = leaderstats and leaderstats:FindFirstChild("Coins")
    if not price or not coins or not coins:IsA("IntValue") or coins.Value < price then return end
    coins.Value -= price
    grantItem(player, itemId)
end)
```

Rate limits, Instance arguments, yields inside handlers, and multi-client testing: `roblox-networking`.

### Frame loop and shared module

```lua
local RunService = game:GetService("RunService")
local rotation = RunService.Heartbeat:Connect(function(dt: number)   -- after physics, every frame
    spinner.CFrame *= CFrame.Angles(0, math.rad(90) * dt, 0)
end)
spinner.Destroying:Once(function() rotation:Disconnect() end)
```

```lua
-- ReplicatedStorage/Shared/GameConfig (ModuleScript)
local GameConfig = table.freeze({
    MaxHealth = 100,
    WeaponDamage = table.freeze({ sword = 25, bow = 15 }),
})
return GameConfig
```

Freezing shared config turns an accidental write into an immediate error instead of a silent
per-context divergence.

## Gotchas

- **Deferred events change ordering.** When `Workspace.SignalBehavior` is `Deferred` (forced by
  Server Authority, and the planned future default), handlers run at the next resumption point,
  not inside the call that fired them. Code that sets a property and expects its `Changed` handler
  to have run on the next line breaks, and a handler may see an Instance that was already
  destroyed. Read state inside the handler and check `instance.Parent` before using it.
- **`nil` on the client right after join.** Replication and streaming deliver objects over time.
  Use `WaitForChild` (with a timeout for optional content) on the client; on the server, objects
  you created exist immediately.
- **Legacy globals.** `wait()`, `spawn()` and `delay()` are throttled legacy scheduling; use
  `task.wait`, `task.spawn`, `task.defer`, `task.delay`.
- **`type` vs `typeof`.** `type(v)` cannot tell Roblox types apart (an Instance and a CFrame both
  report `"userdata"`); use `typeof(v)` to get `"Instance"`, `"CFrame"` and so on.
- **Superseded `Async` methods.** Many engine methods now have `...Async` replacements (for example
  `Player:LoadCharacterAsync()`, `Humanoid:ApplyDescriptionAsync()`). Check the API page before
  using an older name in new code.
- **`BindableEvent` is not a security boundary.** It only works inside one machine (server to
  server, or client to client) and never replaces a remote.
- **Type warnings depend on the solver.** Triage them against the solver and mode the place
  actually uses (`Workspace.UseNewLuauTypeSolver`, `Workspace.LuauTypeCheckMode`, or a
  `--!strict` / `--!nonstrict` comment), not against older behavior.

## Resources

- Read [`references/client-server.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/other-engines/roblox-luau/references/client-server.md) when you need the replication timing details,
  `WaitForChild` behavior, Bindables, Attributes and CollectionService tags, or Studio test modes.

## Related skills

- `roblox-networking`: remote contracts, validation, rate limits, replication, Server Authority.
- `roblox-datastores`: persistence (server only).
- `roblox-studio-workflow`: editing an existing place, Studio MCP, and test evidence.
- `save-systems`, `input-systems`, `game-ai`: engine-neutral patterns to implement in Luau.

## Version notes

Roblox API notes verified 2026-11-30. Local tool versions checked 2026-12-14.

- Luau's New Type Solver reached general release in November 2025 for nocheck and non-strict
  scripts. Strict-mode places opt in with `Workspace.UseNewLuauTypeSolver = Enabled`;
  `Workspace.LuauTypeCheckMode` sets the default mode. The checker runs at edit time only.
- `SignalBehavior.Default` currently behaves as `Immediate`; Roblox states it will become
  `Deferred`.
- `Player:LoadCharacter()` is deprecated in favour of `LoadCharacterAsync()`.
- Tool versions checked: Rojo 7.7.1, selene 0.33.0, luau-lsp 1.71.0, Luau 0.750.
- [selene 0.33.0](https://github.com/Kampfkarren/selene/releases/tag/0.33.0) parses
  `while local` and `while const`. For a syntax error confined to lint, check the parser version.
- [luau-lsp 1.71.0](https://github.com/JohnnyMorganz/luau-lsp/releases/tag/1.71.0)
  switched `analyze` to the new solver by default. Check pinned CI and Studio settings
  before changing code to silence a new diagnostic. Compare with
  `--flag:LuauSolverV2=false` if reproducing an older solver's result.
- To re-check an API: append `.md` to its Creator Hub URL, or start from
  `https://create.roblox.com/docs/llms.txt`.

Sources: `https://create.roblox.com/docs/reference/engine/classes/Workspace`,
`https://create.roblox.com/docs/reference/engine/enums/SignalBehavior`,
`https://create.roblox.com/docs/scripting/events/deferred`,
`https://create.roblox.com/docs/reference/engine/classes/Player`,
`https://devforum.roblox.com/t/general-release-luau%E2%80%99s-new-type-solver/4084991`,
GitHub releases for rojo-rbx/rojo, Kampfkarren/selene, JohnnyMorganz/luau-lsp, luau-lang/luau.
