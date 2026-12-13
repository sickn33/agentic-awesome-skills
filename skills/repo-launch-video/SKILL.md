---
name: "repo-launch-video"
description: "Make a short launch or release video for a software project from its own repository."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/repo-launch-video/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# Repo Launch Video

## When to Use

Make a short launch or release video for a software project from its own repository. Reads the README, package manifest, changelog and examples, collects only facts the repo states, then shows the real thing (its actual code, commands, output and API names) moving on one continuous stage instead of a deck of title slides, and renders a 15–30s MP4 plus a README GIF. Use when someone asks for a launch video, demo video, release video, promo or "what this project does" video for a repo, library, CLI, API or developer tool, or for a video of a new version or changelog.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/repo-launch-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/repo-launch-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

A 15–30 second film that makes a developer understand what a project does and want to try it, made from the repository itself. The two ways these go wrong are **invented facts** (a star count, a benchmark, a feature the repo never claims) and **a slide deck** (a centred title, then a bullet list, then another title). This skill prevents both.

## 1. Collect the facts (before any design)

Read, in this order, and stop when you have enough:

1. `README*`: the tagline, the first code example, the feature list, the install line.
2. The manifest (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, …): exact name, install command, binary name.
3. `CHANGELOG*` or the latest release notes, if the video is about a release.
4. `examples/`, `docs/`, screenshots or logos already in the repo (`assets/`, `media/`, `.github/`).

Write `video/facts.md`: every string that may appear on screen, each with the file and line it came from. Nothing goes on screen that is not in this file.

- **Never invent numbers.** Stars, downloads, speed-ups, user counts and percentages appear only if the repo states them, quoted as stated. If the user gives you a number, record it as `source: user`.
- **Code is copied, not written.** On-screen code is the README's own example, trimmed but not reworded. API names, flags and output are exactly the repo's.
- **Running the tool is allowed only if it is cheap and safe** (`--help`, a quickstart that needs no keys or network). Real output beats a mock; a mock must be labelled as such in `facts.md`.

## 2. Pick the spine

One sentence a viewer could repeat: usually the README tagline. The first two seconds must say it (name + what it does), because most viewers leave by second three.

Then pick **one** of these structures:

| Structure | Use when | Beats |
|---|---|---|
| Before → after | The project replaces something tedious (a library over a raw API, a CLI over a manual task) | the painful version, then it collapses into the project's version, then 2–3 features, then install |
| Watch it work | The output is visual or the command is the product (CLI, generator, dev server) | type the command, show the real output arriving, one variation, then install |
| What's new | A release or changelog | version number, then 2–4 changes each shown working, then upgrade command |

Three features at most. A fourth one is a list, and lists read as slides.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

3. Direct it as one stage, not slides · 4. Build and render · 5. Check before you hand it over
