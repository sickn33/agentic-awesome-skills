---
name: "itch-publish"
description: "Publishes and updates games on itch.io with the butler CLI: butler push to user/game:channel, channel platform tags, HTML5 builds, --userversion and CI uploads."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/itch-publish/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# itch.io Publish (butler)

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/itch-publish/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/itch-publish). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Get a build onto an itch.io page and keep it updated. The page is created in the browser by
the user; every upload goes through **butler**, itch.io's CLI, with one command: `butler push`.
butler diffs against the channel's previous build and uploads only what changed. CI and the
full flag list live in [`references/butler-ci.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/workflows/itch-publish/references/butler-ci.md); limits and dated rules are in Version notes.

## When to use

- Creating or updating an itch.io page, installing or logging in to butler, pushing a build,
  choosing channel names, versioning uploads, shipping a jam, demo or release build.
- Project signals: `butler` in scripts or CI, `BUTLER_API_KEY`, a `.itch.toml` manifest.

**Not for:** Steam (use `steam-publish`); jam scope and schedule (use `game-jam`; this skill is
only the upload); building or exporting the game (engine skills).

## Workflow

1. **The page must exist first.** butler pushes only to an existing page. Ask the user to
   create it at `itch.io/game/new` and report the page URL. Settings to ask for: *Kind of
   project* stays **Downloadable** for native builds or becomes **HTML** for a browser game;
   visibility stays **Draft** (or Restricted, with a password, for testers) until the page is
   finished, because the first public publish puts it on Most Recent once and never again.
2. **Work out the target.** `<user>/<game>` is the lowercase page address:
   `finji.itch.io/overland` is `finji/overland`. Pick channel names now (Pattern 2) and reuse
   them forever.
3. **Install butler.** Locally from `itchio.itch.io/butler` or the itch app; in CI use the
   pinned, checksum-verified install in the reference. Check with `butler version`.
4. **Prepare a portable build folder:** exactly the files a player runs. Push a folder (or one
   `.zip` of that folder), never an installer or a pre-compressed pack (Gotchas).
5. **Dry-run the push** and read the file list (Verify, step 1). This needs no login.
6. **Log in.** `butler login` opens a browser, so ask the user to run it and approve. In CI,
   set `BUTLER_API_KEY` from a secret instead.
7. **Push:** `butler push <dir> <user>/<game>:<channel> --userversion <version>`. The first
   push uploads everything; later pushes to the same channel upload the diff.
8. **Finish the page.** Ask the user, on *Edit game*, to fix platform tags (tick only platforms
   the build was run on), tick *This file will be played in the browser* for an HTML channel,
   answer the **AI generation disclosure**, set adult content under *Metadata →
   Classification*, and Save.
9. **Update later** by pushing to the same channel. `butler push-preview` shows what will
   change first.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Verify · Gotchas
