---
name: aglit
description: "Set up remote control of Mac and Windows computers with the Aglit CLI, then control one or many of them from a web Console or phone app."
category: devops
risk: critical
source: self
source_type: self
date_added: "2026-12-17"
author: Aglit-AI
tags: [remote-control, remote-desktop, multi-computer, cli, mac, windows]
---

# Aglit

## Overview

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

### 1. Install the CLI

```bash
npm install -g @aglit-ai/cli
```

If Node.js 22+ is missing, point the user to the installer on https://aglit.ai/docs/ instead of installing Node yourself.

### 2. Run setup

Run `aglit` in the user's terminal. Guided setup signs the user in, turns on Anywhere Access and asks for screen and input permissions. The user signs in and approves every operating-system prompt themselves; never type their credentials or click permission prompts for them.

### 3. Verify and hand over

Run `aglit status --json` and confirm the computer shows as signed in and online. Then tell the user they can control it from https://console.aglit.ai (or `aglit console`) and from the Aglit app for [iPhone](https://apps.apple.com/app/id6754395814) or [Android](https://play.google.com/store/apps/details?id=ai.aglit.mobile). Repeat steps 1 to 3 on each other computer they want to add.

## Examples

```text
User request: Set this Mac up so I can control it from my phone.
Inputs: none beyond the user's Aglit sign-in.
Expected result (illustrative): CLI installed, setup finished after the user signed in and approved permissions, `aglit status --json` shows the computer online, and the user opens it in the Aglit iPhone app.
```

## Limitations

- Setup on the computer itself runs on macOS and Windows; Linux is available only as a virtual machine that Aglit creates (`aglit vm create --os linux`).
- Setup cannot finish without the user's own sign-in and permission approvals; if they decline, report which step is incomplete rather than retrying.
- A successful install alone does not mean the computer is reachable; only `aglit status` confirms that.

## Safety and side effects

Installs a global npm package and starts a background service that, with the user's approval, allows remote screen viewing and input on this computer. Access is limited to the user's own Aglit account and team. Only set up computers the user owns or is authorized to manage, and tell anyone else who uses the computer that it can be viewed and controlled remotely.

## Sources and related skills

- Docs: https://aglit.ai/docs/
- Skill repository: https://github.com/Aglit-AI/aglit-skill
- Related: `computer-use-mini` drives a local browser and desktop directly; Aglit instead sets up remote control for a person.
