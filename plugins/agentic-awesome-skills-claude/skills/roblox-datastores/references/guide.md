# roblox-datastores

## Patterns

### Load on join

```lua
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local store = DataStoreService:GetDataStore("PlayerData")

local DEFAULT = { Coins = 0, Level = 1 }

Players.PlayerAdded:Connect(function(player)
    local key = "Player_" .. player.UserId
    local ok, data = pcall(function()
        return store:GetAsync(key)
    end)
    if not ok then
        warn("Profile load failed")  -- network failure, not a new player
        player:SetAttribute("DataLoaded", false)
        return
    end
    applyToLeaderstats(player, data or table.clone(DEFAULT))  -- nil means a genuinely new player
    player:SetAttribute("DataLoaded", true)
end)
```

### Save with UpdateAsync (session ownership still required)

The example requires a project session manager. Acquire the lock atomically with the initial load instead of using the read-only example above. Serialize saves per key. Capture the owned token and expected revision before yielding. On a conflict, stop and reconcile. The example uses an existing envelope with `session`, `revision` and `profile` fields.

```lua
local function savePlayer(player)
    if player:GetAttribute("DataLoaded") ~= true then return end
    local key = "Player_" .. player.UserId
    local token, revision = sessionManager:snapshot(key)
    if not token or type(revision) ~= "number" then return end
    local newData = gatherDataFor(player)
    local ok, saved = pcall(function()
        return store:UpdateAsync(key, function(old, info)
            if not info or type(old) ~= "table" or old.session ~= token or old.revision ~= revision then
                return nil
            end
            local nextValue = table.clone(old)
            nextValue.profile = newData
            nextValue.revision = revision + 1
            return nextValue, info:GetUserIds(), info:GetMetadata()
        end)
    end)
    if not ok or not saved then
        warn("Save failed or cancelled. Reconcile before retrying.")
        return
    end
    sessionManager:acknowledge(key, token, saved.revision)
end
```

The project supplies non-yielding snapshot and data capture helpers, revision tracking, lease renewal and a final save-and-release operation. Use a reviewed profile library if these are missing.

### Save on leave and on shutdown

```lua
Players.PlayerRemoving:Connect(savePlayer)

game:BindToClose(function()
    local players = Players:GetPlayers()
    local remaining = #players
    for _, player in players do
        task.spawn(function()
            savePlayer(player)
            remaining -= 1
        end)
    end
    while remaining > 0 do task.wait() end  -- the server waits at most 30 s in total
end)
```

### Retry only what is safe to repeat

```lua
local function withRetry(fn, attempts)
    attempts = attempts or 3
    for i = 1, attempts do
        local ok, result = pcall(fn)
        if ok then return true, result end
        if i < attempts then task.wait(2 ^ i + math.random()) end  -- jitter: servers don't retry in step
    end
    return false
end
```

A failed write does not prove the write did not happen; the server may only have missed the
response. Blindly retrying a full snapshot can revert a newer write. Repeating
`IncrementAsync` can add twice. When the outcome matters, confirm with an uncached read
(`DataStoreGetOptions` with `UseCache = false`) before retrying.

### Teleports: keep the session open until the player leaves

Don't save and release before `TeleportAsync`. Let `PlayerRemoving` do the final save and unlock, and
let the destination wait for the lock when it loads. A teleport can throw, fire `TeleportInitFailed`
later, or fail without either. In all three cases the player is still here and earning, and an open
session needs no recovery.

- Handle one teleport per player at a time, with one attempt limit for thrown errors and events
  together. Give up after about a minute without an answer.
- For a private server set `TeleportOptions.ReservedServerId` to a GUID you generate. Servers that use
  the same ID send their players to the same server. `ReserveServerAsync` and access codes are
  deprecated.
- `TeleportAsync` runs in Studio's **Test** and **Team Test** modes, but not in Server & Clients.

### Leaderboard with OrderedDataStore

```lua
local board = DataStoreService:GetOrderedDataStore("Coins")
local written = pcall(function() board:SetAsync("Player_" .. player.UserId, coins) end)
if not written then warn("Leaderboard update failed") end

local ok, pages = pcall(function()
    return board:GetSortedAsync(false, 10)   -- false = descending, highest first
end)
if ok then
    for rank, entry in pages:GetCurrentPage() do
        print(rank, entry.value)
    end
end
```

Values must be integers. For a few specific players (friends, a party), `BatchGetAsync(keys)`
reads up to 100 keys in one request instead of paging the whole board.

## Gotchas

- **Defaults saved over real data.** A failed load treated as "new player" wipes progress on the
  next save. Gate saves on "load succeeded", not on "load did not fail".
- **`SetAsync` races between servers.** During a teleport or fast rejoin two servers can hold the
  same player; the last blind write wins. Use `UpdateAsync` with session ownership.
- **Yields or side effects inside the `UpdateAsync` callback.** The callback cannot yield, and
  Roblox re-runs it when another server changed the key first, so granting items, firing remotes
  or incrementing counters inside it can happen twice. Act after the call returns.
- **No `BindToClose` save.** Players in the server at shutdown lose everything since the last
  periodic save.
- **Reading the Player after a yield in `PlayerRemoving`.** Since 2026-11-11 the server destroys
  the Player 5 seconds after `PlayerRemoving` handlers run. Read every value you save before the
  first yield.
- **Saving on every change.** Throttling queues requests and then drops them with 301-306 errors.
  Coalesce changes and save on a timer and on leave.
- **Stale reads.** `GetAsync` caches a key for about four seconds after the first read, so an
  immediate re-read after a write may return the old value.
- **Non-serializable values.** Only JSON-like data persists: numbers, strings, booleans, and tables
  with string or sequential number keys. Convert `Vector3`, `CFrame`, `Color3` and Instances to
  plain tables first.
- **Metadata and UserIds cleared on write.** Once a key has metadata or UserIds, every write must
  supply them again or they are removed.
- **`DataStoreKeyInfo` is nil for ordered stores.** They have no versioning or metadata; use a
  regular `DataStore` when you need those.
- **Temporary cross-server state.** Matchmaking and per-round data belong in `MemoryStoreService`, not
  DataStores. Keep waiting players in a hash map record changed with `UpdateAsync`; a
  `MemoryStoreQueue` can't remove or refresh one entry, so people who cancel still get matched.

## Resources

- Read `references/sessions-and-limits.md` before shipping save code or when debugging rollbacks,
  duplication, or throttling: session locking, versioning and metadata, pagination, request
  budgets, storage limits, Right to be Forgotten, and Open Cloud.

## Related skills

- `roblox-luau`: services, events, and the server/client model.
- `roblox-simulator-economy`: repairing loaded values and offline earnings.
- `save-systems`: engine-neutral serialization, slots, and migration.

## Version notes

Last verified: 2026-11-30; the teleport section 2026-12-27.

- `ReservedServerId` was added in October 2026 and `TeleportAsync` in Studio tests in November 2026.
- Since 2026-07-29, in-game and Open Cloud requests share one per-experience budget per request
  type: 300 per minute plus a per-CCU multiplier (reads 40, writes 20, lists 2 for standard and
  ordered stores). `UpdateAsync` spends from both read and write. Per-server limits still apply.
- Storage limit per experience: 500 MB + 1 MB per lifetime user, measured on the compressed latest
  version of each key.
- Per key: about 25 MB per minute of reads and 4 MB per minute of writes. Value size: 4,194,304
  characters. Key, store and scope names: 50 characters.
- `BindToClose` handlers get 30 seconds in total. Studio Run mode uses its own lower static
  limits; test rate limits in Team Create.
- Automated Right to be Forgotten processing for data stores was in beta during 2026; check its
  status before relying on it.

Sources: `https://create.roblox.com/docs/cloud-services/data-stores`,
`https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits`,
`https://create.roblox.com/docs/reference/engine/classes/GlobalDataStore`,
`https://create.roblox.com/docs/reference/engine/classes/DataModel` (BindToClose),
`https://devforum.roblox.com/t/unifying-data-stores-open-cloud-and-game-apis-and-increasing-storage-limits/4739240`,
`https://create.roblox.com/docs/studio/mcp-open-cloud`,
`https://create.roblox.com/docs/projects/teleport`,
`https://create.roblox.com/docs/reference/engine/classes/TeleportOptions`,
`https://create.roblox.com/docs/cloud-services/memory-stores/queue`,
`https://devforum.roblox.com/t/4975616`.
