---
name: remotion-upgrade
description: "Plan a version-aligned Remotion upgrade across workspaces and identify rollback and render checks."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [remotion-upgrade, video]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Remotion upgrade planning

## When to Use

Plan a version-aligned Remotion upgrade across workspaces and identify rollback and render checks.

## Prerequisites

Read workspace manifests, the active lockfile and package manager declaration. Inventory remotion and @remotion packages separately from third-party peers and installed agent skills.

## How It Works

For a package-only plan, check whether the installed CLI supports `--skip-skills`. If it does not, propose a manual package update. Exclude agent skills, marketplaces, plugins and hooks from the dependency change. List these exclusions in the manifest and lockfile review.

1. Compare resolved versions with the requested target and its release notes. Identify conflicting workspace overrides, React peers and Mediabunny ranges. Keep independent dependencies on their own version scheme.
2. Propose a single reversible manifest and lockfile change. Specify a baseline composition with known props, frame samples, audio length and render settings. Include a rollback to the recorded dependency graph.

## Examples

> The CLI is one patch ahead of the renderer in a monorepo.

### Verification

Expect a table showing both resolutions and their owning workspaces. Recheck the resolved graph and compare baseline frames before accepting the target.

## Limitations

Matching manifest ranges can hide duplicate resolutions. Without a lockfile report uncertainty. Do not install packages or rewrite a lockfile during planning.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/remotion-dev/skills/tree/82b4a2d87e24bab5384976b91a8aa2ed3da4162a/skills/remotion-upgrade)
