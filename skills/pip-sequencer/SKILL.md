---
name: pip-sequencer
description: "Undo a pip or uv change that broke a Python virtualenv. Use on ImportError, version conflicts or failing tests after an install or upgrade, or to snapshot a venv before a risky one."
category: development
technologies: [Python, pip, uv]
risk: critical
source: https://github.com/Rahil-Maniar/pip-sequencer
source_repo: Rahil-Maniar/pip-sequencer
source_type: community
license: MIT
license_source: https://github.com/Rahil-Maniar/pip-sequencer/blob/v0.9.0/LICENSE
date_added: "2027-01-02"
author: Rahil-Maniar
tags: [python, pip, uv, virtualenv, rollback, snapshot]
---

# Undo Python package changes with pip-sequencer

## Overview

`pseq`, the command of pip-sequencer, records pip and uv changes to a virtualenv and restores an earlier state with exact versions. Unlike reinstalling old versions by hand, a rollback also restores changed dependencies and removes packages that the change added.

## When to Use

- Code that worked before fails with an ImportError, ModuleNotFoundError or version conflict after packages changed.
- The user asks to undo an install, upgrade or uninstall.
- A risky upgrade is coming up and the current state should be restorable.

Don't use it if the project has an up-to-date `uv.lock`: restore `pyproject.toml` and `uv.lock` from Git and run `uv sync` instead.

## Prerequisites

Run `pseq status --json`. If the command is missing, ask the user before installing it with `uv tool install pip-sequencer==0.9.0` or `pipx install pip-sequencer==0.9.0`. Installing and rolling back download packages from the configured index.

## How It Works

### 1. Check what can be undone

`pseq status --json` shows the environment, recent changes, failed installs and checkpoints. Confirm that it is the environment that the project uses; choose another with `--python PATH`. Without checkpoints, past changes can't be undone with pseq.

### 2. Preview, then roll back

```bash
pseq rollback --dry-run --json   # what would be installed and removed
pseq rollback                    # undo the last change; repeat to go further back
```

Show the user the preview first, unless they already asked for the change to be undone. Pass a checkpoint ID or name to return to that state.

### 3. Verify

Run the import or test that failed. The rollback prints a command that reverses it.

### Before changing packages

```bash
pseq checkpoint before-upgrade
pseq install "httpx>=0.27" --reason "async client for the API" --json
pseq rollback before-upgrade
```

## Examples

```text
User request: app.py stopped importing since someone upgraded packages. Fix it without editing app.py.
Inputs: a project whose .venv was changed with pseq
Expected result: the earlier versions are restored, and app.py runs unchanged
```

## Limitations

- It can only undo changes that it recorded, or return to a saved checkpoint.
- It doesn't track conda or poetry.
- A rollback needs the earlier versions to still be available from the index, and packages from a custom index need the same option after `--`.
- Tested on Windows with Python 3.7 and 3.13; macOS and Linux are untested.

## Safety and side effects

Installing, uninstalling and rolling back change the selected environment. pseq writes `.pip_sequence.json` and `.pseq/` in the project, and removes credentials in URLs from the history. It sends nothing except the usual requests of pip or uv.

## Sources and related skills

Adapted from the skill in https://github.com/Rahil-Maniar/pip-sequencer (v0.9.0, MIT).
