# game-jam

## Patterns

### 1. Scope budget by jam length (plan backwards from the deadline)

```text
              | 48-hour jam            | 72-96 hour jam        | 1-week jam
--------------|------------------------|-----------------------|------------------------
Core mechanic | 1, proven by hour 6    | 1-2                   | 2-3 interacting
Levels/content| 1 hand-made or gen'd   | 3-5                   | 8-12 + progression
Art           | placeholder/1 palette  | cohesive 1-artist set | themed set + UI
Audio         | 3-5 SFX + 1 loop       | SFX + 1-2 tracks      | adaptive music
SHIP BUFFER   | last 8-10 h            | last 12-16 h          | last full day
```

### 2. The 48-hour timeline

```text
H0-2    Choose a concept and define success and failure.
H2-6    Build the smallest playable loop with placeholder art.
H6-16   Reserve the first night for sleep and meals.
H16-20  Tune one level and test the main mechanic.
H20-24  Playtest, cut weak features and check an early export.
H24-28  Add essential visuals and audio, then freeze features.
H28-38  Reserve the second night for sleep and meals.
H38-42  Fix blockers and check the exported build.
H42-46  Prepare screenshots and credits. The user submits the entry.
H46-48  Check the listing and keep a buffer for upload problems.
```

Shift the rest windows to match local nights. Allow regular breaks and protect normal sleep throughout the event. Cut features whenever the work exceeds the time available.

### 3. Feature triage

```text
For every feature, in order:
  1. Does the core loop work without it?  -> yes: stretch goal, not MVP.
  2. Would a player notice it missing?    -> no: cut it.
  3. Is it under 30 minutes of work?      -> no: defer past the ship buffer.
Under deadline pressure the default is CUT; it can return in a post-jam version.
```

### 4. `JAM.md` skeleton

```text
Jam: <name + URL>     Deadline: <UTC> / <local>     Upload lock: yes/no
Rules: team | assets | AI | platforms | submit where
Concept: You <verb> to <goal> while <constraint>.
MVP: <core mechanic>, <hook>, start/play/end/restart
Stretch (in cut order): ...
Cut log: <hour> cut <feature> because <reason>
```

## Verify

Run these before submitting, on the exported build, not the editor:

1. **Export from the command line** with the engine skill's export path (for example
   `godot-export` or `unity-build-pipeline`) and confirm it exits 0.
2. **Clean-path test.** Zip the export, unzip it into a new temporary folder outside the
   project, and launch it there (or, for a web build, serve that folder on `127.0.0.1` and load
   it in a headless browser). Missing assets and wrong working directories show up only here.
   Read the log or browser console for errors.
3. **Package check.** List the zip: the executable or `index.html` at the top level, no
   project files, editor folders or debug symbols. For itch.io, run the `butler push
   --dry-run` check from `itch-publish`.
4. **Rules check.** Re-read the rules block in `JAM.md` against the build: platforms, controls
   (keyboard and mouse if required), credits and asset licences on the page, AI rule.
5. Extract into a fresh folder and play through to a restart. Check for soft locks.
   Keep submission separate. With the user’s authorization, confirm the entry appears
   on the jam’s entries page. Uploading to a game page alone does not enter it.

## Gotchas

- **Scope creep.** If the loop is not playable by the first third of the clock, cut now.
- **No ship buffer.** Exporting, zipping and writing the page takes 1 to 3 hours and usually
  surfaces a build bug. Treat the deadline as two hours earlier than it is.
- **Submitted to the page, not the jam.** On itch.io a jam entry is a separate submission from
  the jam page.
- **Fixing after the deadline.** Where uploads lock, the locked build is rated, and linking a
  "fixed" build elsewhere can disqualify the entry. Where fixes are allowed (Ludum Dare),
  fix bugs only and list the changes.
- **Untested export.** "Works in the editor" is not "works in the build."
- **Unlicensed or AI-made assets.** Web-scraped music, fonts or sprites can break jam rules and
  later distribution; credit every asset. AI rules differ sharply between jams: some
  disqualify AI art or audio, others only ask you to opt out of rating categories.
- **Polishing before the loop is fun.** Juice multiplies fun; it cannot create it.
- **Deadline time zone.** Jams state deadlines in one zone; GGJ sites use local time. Store
  both in `JAM.md`.

## References

- `prototype-fast`: read for greyboxing and the throwaway-vs-keep call before committing jam
  hours to a mechanic.
- `itch-publish`: read for the page, channels and `butler push` when the jam runs on itch.io.

## Related skills

- Engine cores (`phaser-core`, `love2d-core`, `godot-gdscript`, ...) and genre skills
  (`platformer`, `roguelike`, ...) build the loop the jam scopes around.

## Version notes

Last verified: 2026-11-30. Rules change between editions; read the live page for the edition
being entered.

- **Ludum Dare:** Compo is solo, 48 hours, all content made during the event, source code
  included. Jam is 72 hours, solo or team, any base code; third-party or older assets mean
  opting out of the matching categories. Each event ends with one Submission Hour for
  packaging; porting can follow. AI tools are allowed, but entries opt out of any category
  where a generator did most (about 90%) of the work. Entries live on ldjam.com and link to
  builds hosted elsewhere. The organiser has announced October 2028 as the last scheduled
  event.
- **GMTK Game Jam 2027** (itch.io, August 11 to 15, 2027): solo or team; the game must be
  free and have a Windows version (download or browser) playable with keyboard and/or mouse;
  no generative AI for art or audio, in the game or the itch.io thumbnail. Upload to itch.io
  rather than linking a build hosted elsewhere: uploads lock during voting. The web uploader
  takes files up to 1 GB; larger builds go through butler.
- **Global Game Jam 2027:** jam week January 25 to 31, 2027; sites run their own 48-hour window
  and deadline in local time. Teams choose their own licence and must upload an executable or
  a browser link; the policies page no longer requires source code, but the older "Upload your
  game" page still asks for it, so check your site's rules. No restriction on AI tools beyond
  the existing copyright and IP policies.
- Sources: [Ludum Dare rules](https://ldjam.com/events/ludum-dare/rules),
  [Ludum Dare AI FAQ](https://ludumdare.com/resources/questions/can-i-use-ai),
  [Ludum Dare end date (Game Developer)](https://www.gamedeveloper.com/production/ludum-dare-will-officially-end-in-october-2028),
  [GMTK Game Jam 2027](https://itch.io/jam/gmtk-2027),
  [GGJ policies](https://globalgamejam.org/policies), [GGJ upload guide](https://globalgamejam.org/upload-your-game), [GGJ](https://globalgamejam.org/).
