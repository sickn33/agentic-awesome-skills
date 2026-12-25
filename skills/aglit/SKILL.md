---
name: aglit
description: "Set up remote control of Mac and Windows computers with the Aglit CLI, then control one or many of them from a web Console or phone app."
category: devops
risk: critical
source: https://github.com/Aglit-AI/aglit-skill/tree/285ca6ae91195b11159e99caea34cab6f73b5ee7/skills/aglit
source_repo: Aglit-AI/aglit-skill
source_type: official
license: MIT
license_source: https://github.com/Aglit-AI/aglit-skill/blob/285ca6ae91195b11159e99caea34cab6f73b5ee7/LICENSE
date_added: "2026-12-17"
author: Aglit-AI
tags: [remote-control, remote-desktop, multi-computer, cli, mac, windows]
---

# Aglit

Adapted from the [official Aglit skill](https://github.com/Aglit-AI/aglit-skill/tree/285ca6ae91195b11159e99caea34cab6f73b5ee7/skills/aglit) under the [MIT License](LICENSE).

## Overview

Before installing anything, explain that Anywhere Access uses a persistent background service for remote viewing and input, and that setup may add a Chrome extension with browser access. Identify the signed-in account and every team member or role that can view or control this device. Review team permissions with the owner and stop if access is unclear or excessive.

Aglit lets a person control their own Mac and Windows computers remotely, one at a time or many at once, from the Aglit web Console or the Aglit app for iPhone and Android. This skill installs the public Aglit CLI and starts its guided setup on the computer the agent runs on. It does not drive the desktop itself: after setup, the person controls the computer from the Console or the app.

## When to Use

- The user asks to set up remote control or remote access for this computer ("let me control my office Mac from my phone").
- The user wants to watch or control several of their computers together, or run work on another computer of theirs.
- Do not use it for automating a single local app or web page; use a browser or desktop automation skill for that.

## Prerequisites

- macOS or Windows, and Node.js 22 or newer (`node --version`).
- Network access to npm and aglit.ai.
- An Aglit account; the user signs in during setup. Setup changes system state: it installs a global npm package and, once the user approves them, grants screen recording, input control and a Chrome extension.

## How It Works

### 1. Authorize this device and install the CLI

Verify ownership or management authority and notify other device users first. Verify the official package source, integrity and exact pinned version of `@aglit-ai/cli` and each required component. Obtain explicit consent per device for each installation, persistence, permissions and named recipients before proceeding. Use the approved installer only for those versions. Stop if setup would silently install or enable anything else.

If Node.js 22+ is missing, point the user to the installer on https://aglit.ai/docs/ instead of installing Node yourself.

### 2. Run setup

Run `aglit` in the user's terminal. Guided setup signs the user in, turns on Anywhere Access and asks for screen and input permissions. The user signs in and approves every operating-system prompt themselves; never type their credentials or click permission prompts for them.

### 3. Verify and hand over

Check `aglit status` privately. Report only sign-in, online state and authorized access scope. Never paste raw status JSON, identifiers or tokens. Have the owner verify access from the [Console](https://console.aglit.ai) or mobile app. Repeat authorization separately for each additional device.

### 4. Disable, revoke and uninstall

1. End active sessions, disable Anywhere Access on the device and stop the background service. Disable its automatic startup in the OS.
2. Remove team grants and unlink the device from the owner's account using account administration. Sign out and revoke screen recording, input and browser permissions.
3. Remove the extension from each affected Chrome profile and uninstall the service with the version-specific vendor procedure. For a global npm installation only, remove the CLI with `npm uninstall -g @aglit-ai/cli`.
4. Verify the service stays stopped and remote reconnection fails. If controls differ, consult the [vendor documentation](https://aglit.ai/docs/) and report any remaining access.

## Examples

```text
User request: Set this Mac up so I can control it from my phone.
Inputs: owner sign-in and explicit device-specific consent for verified components and access.
Expected result (illustrative): the owner confirms the Mac is online and accessible from their phone.
```

## Limitations

- Setup on the computer itself runs on macOS and Windows; Linux is available only as a virtual machine that Aglit creates (`aglit vm create --os linux`).
- Setup cannot finish without the user's own sign-in and permission approvals; if they decline, report which step is incomplete rather than retrying.
- A successful install alone does not mean the computer is reachable; only `aglit status` confirms that.

## Safety and side effects

Remote sessions can expose sensitive screen and browser content. Limit team access to approved recipients and revoke it when no longer needed.

## Sources and related skills

- Docs: https://aglit.ai/docs/
- Skill repository: https://github.com/Aglit-AI/aglit-skill
- Related: `computer-use-mini` drives a local browser and desktop directly; Aglit instead sets up remote control for a person.
