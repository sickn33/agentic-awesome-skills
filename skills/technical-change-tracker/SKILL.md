---
name: technical-change-tracker
description: "Track versioned technical changes using primary release notes and repository diffs."
category: development
risk: safe
source: community
source_repo: Elkidogz/technical-change-skill
source_type: community
date_added: "2026-04-05"
author: Elkidogz
tags: [change-tracking, session-handoff, documentation, accessibility, state-machine]
tools: [claude, cursor, gemini, codex]
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/0481157be5cd25480d1d3221fd74006fcaa9796c/skills/technical-change-tracker/SKILL.md"
license_attribution: "Source lead: elkidogz/technical-change-skill. Recover the original files and a matching license or author grant before reuse."
---

# Technical Change Tracker

## When to Use

Track versioned technical changes using primary release notes and repository diffs.

## Workflow

1. Record each project, the last reviewed version or commit and the current target version.
2. Locate its official release notes and compare the old and new tags. Identify changes affecting the user's dependency range, runtime, public API, configuration and security posture.
3. For each relevant change record the old behavior, new behavior, first affected version, source and validation step. Distinguish a reported change from a reproduced change.
4. Sort by user impact. End with the new checkpoint and unresolved items. If one source is unavailable, state which versions remain unverified.

## Example

Compare two tagged releases of a dependency. Record a renamed setting with the first affected version, migration link and a local config check.

## Limitations

This workflow requires evidence for the system under review. Mark observations that remain unverified.

Historical attribution: [technical-change-skill](https://github.com/Elkidogz/technical-change-skill).
