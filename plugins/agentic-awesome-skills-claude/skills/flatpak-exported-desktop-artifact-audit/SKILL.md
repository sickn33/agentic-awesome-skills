---
name: flatpak-exported-desktop-artifact-audit
description: "Compare staged Flatpak desktop and MetaInfo basenames with the selected application ID and export conventions."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-05"
author: Koushik-Katkam
tags: [desktop, validation, offline]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/ba1f53c01b92748068f2e2a2d2fd2efaef817392/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2972. Code and third-party material have separate terms."
---

# Flatpak Exported Desktop Artifact Audit

## Overview

Compare staged Flatpak desktop and MetaInfo basenames with the selected application ID and export conventions. Interpret findings within the stated evidence profile.

## When to Use

- Use when a Flatpak build completes but its primary launcher or software-center file is missing on the host.
- Choose `appstream-desktop-launchable-audit` if the filenames are correct but a software center cannot resolve the launchable ID.

## Prerequisites

Use Python 3.12 and the standard library with a small authorized local capture. Prepare [the verification block](references/verification.md) and inspect the supported inputs before execution.

## How It Works

### 1. Collect the evidence

Supply app_id and staged launchers and metainfo as basenames only from the selected export directories.

### 2. Evaluate the records

Check desktop export prefix patterns and MetaInfo or legacy AppData filename matches. Verify the project-required primary launcher and metadata file exist.

### 3. Verify the result

Report the first relevant finding codes and locations. Preserve uncertainty from any missing observation. Retain the fixture input and expected output so the result can be independently replayed.

## Examples

> Check this release artifact because a Flatpak build completes but its primary launcher or software-center file is missing on the host.

org.example.StudioTools.desktop fails the selected pattern for org.example.Studio because the suffix lacks a valid separator. This is an illustrative result. Run `python -I verify.py --self-test` and compare the structured output.

## Limitations

- Covers a declared desktop export profile of staged filenames. Does not install Flatpak, rewrite manifests or inspect exported services, icon caches or renamed files.
- A clean result applies to the supplied capture and selected profile.

## Safety and side effects

Read one explicitly selected, stable local evidence file. Use a reviewed capture with private paths and identifiers redacted as appropriate. The code makes no network requests and performs no writes or subprocess execution.

## Sources and related skills

- [Flatpak desktop conventions](https://docs.flatpak.org/en/latest/conventions.html)
- [electron-development](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/electron-development/SKILL.md)
- [fedora-hyprland-installer](https://github.com/sickn33/agentic-awesome-skills/blob/6c7b341823618ce04329bd675b5059e80235691e/skills/fedora-hyprland-installer/SKILL.md)
