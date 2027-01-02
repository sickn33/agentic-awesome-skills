---
name: devcontainer-setup
description: "Draft a new devcontainer configuration for Python, Node, Rust or Go projects. Covers editor settings, language features and persistent volumes. The upstream template and setup helpers are not bundled."
risk: critical
source: vibeship-spawner-skills (Apache 2.0)
date_added: 2026-03-06
license: CC-BY-SA-4.0
license_source: "https://github.com/trailofbits/skills/blob/c6097699e4553f0dda4db615330f4a5097c4ff99/LICENSE"
license_attribution: "Adapted for AAS from trailofbits/skills. Original: https://github.com/trailofbits/skills/blob/c6097699e4553f0dda4db615330f4a5097c4ff99/plugins/devcontainer-setup/skills/devcontainer-setup/SKILL.md. The legacy Vibeship source label is incorrect. The guide and support files are from Trail of Bits. AAS revised the setup, version checks and handling of mounts. CC-BY-SA-4.0 for the support files listed in UPSTREAM-NOTICE.md"
---
## Bundled upstream support

This guide adapts [Trail of Bits’ original guide](https://github.com/trailofbits/skills/blob/c6097699e4553f0dda4db615330f4a5097c4ff99/plugins/devcontainer-setup/skills/devcontainer-setup/SKILL.md) under CC-BY-SA-4.0. The historical Vibeship and Apache label in the source field is incorrect. Preserve the Trail of Bits attribution and share-alike terms.

Supporting files are included at skill-relative paths. See [UPSTREAM-NOTICE.md](UPSTREAM-NOTICE.md) for their pinned sources, licenses, hashes, and import changes.

# Devcontainer Setup Skill

Draft a development container from the project requirements. Verify the base image and tools before proposing lifecycle commands.

## When to Use
- User asks to "set up a devcontainer" or "add devcontainer support"
- User wants a sandboxed Claude Code development environment
- User needs isolated development environments with persistent configuration

## When NOT to Use

- User already has a devcontainer configuration and just needs modifications
- User is asking about general Docker or container questions
- User wants to deploy production containers (this is for development only)

## Missing template prerequisite

This tracked bundle includes the two references and their CC-BY-SA-4.0 notice/license, but no resources directory, Dockerfile, devcontainer.json, post_install.py, .zshrc or install.sh. The workflow below describes an upstream design, not runnable bundled automation. Stop that template-copy/helper path when files are absent. Draft a minimal reviewed configuration from the project requirements or use a separately reviewed immutable upstream source; do not execute an invented helper or automatically install plugins. Preserve existing configuration and lockfiles.

Devcontainers execute image/feature/lifecycle/build code and mount host files; they are not a strong boundary for hostile repositories by default. Avoid Docker socket, host credentials, privileged mode and NET_ADMIN. Agent-writable firewall rules are not an independent network boundary. Scope persistent volumes per project/user and consider retained credentials. Install/configuration/marketplace changes require authorization. Validate from a disposable trusted checkout before opening an untrusted project.

Review the effective mounts and environment before starting the container. Mount the reviewed `.devcontainer/` read-only at the actual workspace path and check for a second writable alias. Check whether bubblewrap and socat are available and whether sandboxing is active. Their presence alone proves no isolation. Remove automatic forwarding of `CLAUDE_CODE_OAUTH_TOKEN` and `ANTHROPIC_API_KEY` from `remoteEnv`. Do not expose host secrets, home configuration or shared credential volumes to build and lifecycle code.

## Workflow

```mermaid
flowchart TB
    start([User requests devcontainer])
    recon[1. Project Reconnaissance]
    detect[2. Detect Languages]
    generate[3. Generate Configuration]
    write[4. Write files to .devcontainer/]
    done([Done])

    start --> recon
    recon --> detect
    detect --> generate
    generate --> write
    write --> done
```

## Phase 1: Project Reconnaissance

### Infer Project Name

Check in order (use first match):

1. `package.json` → `name` field
2. `pyproject.toml` → `project.name`
3. `Cargo.toml` → `package.name`
4. `go.mod` → module path (last segment after `/`)
5. Directory name as fallback

Treat manifest values as data. Replace runs outside lowercase ASCII letters and digits with a single hyphen after lowercasing. Strip leading and trailing hyphens. Reject empty or colliding slugs. Serialize JSON without raw string substitution.

### Detect Language Stack

| Language | Detection Files |
|----------|-----------------|
| Python | `pyproject.toml`, `*.py` |
| Node/TypeScript | `package.json`, `tsconfig.json` |
| Rust | `Cargo.toml` |
| Go | `go.mod`, `go.sum` |

### Multi-Language Projects

If multiple languages are detected, configure all of them in the following priority order:

1. **Python** - Primary language, uses Dockerfile for uv + Python installation
2. **Node/TypeScript** - Uses devcontainer feature
3. **Rust** - Uses devcontainer feature
4. **Go** - Uses devcontainer feature

For a trusted Python and npm project with uv, npm and both lockfiles available, an optional `postCreateCommand` could be:
```
uv sync --locked && npm ci
```

Review package scripts and build hooks before enabling lifecycle commands. Leave the command unset if dependencies or authorization are missing. Merge the arrays and objects below into the named fields, preserving existing entries.

## Phase 2: Generate Configuration

Only if a separately reviewed template source is actually available, substitute:

- `{{PROJECT_NAME}}` → Human-readable name (e.g., "My Project")
- `{{PROJECT_SLUG}}` → Slug for volumes (e.g., "my-project")

Then apply language-specific modifications below.

## Base Template Features

The historical upstream design describes these tools. Check the actual image before relying on them:

- **Historical upstream design:** Claude Code and optional marketplace plugins; none are bundled or approved for automatic activation
- **Python 3.13** via uv (fast binary download)
- **Node 22** via fnm (Fast Node Manager)
- **ast-grep** for AST-based code search
- **Historical upstream design:** network tools; do not grant NET_ADMIN by default or call this enforced isolation
- **Modern CLI tools**: ripgrep, fd, fzf, tmux, git-delta

---

## Language-Specific Sections

Feature tags below show the major release line and can change. Select a reviewed version and verify the resolved artifact before building. Use the project toolchain constraints for runtime versions and omit any unverified feature.

### Python Projects

**Detection:** `pyproject.toml`, `requirements.txt`, `setup.py`, or `*.py` files

**Dockerfile additions:**

If uv is available, choose a Python version compatible with `pyproject.toml`. Supply the approved version via the PYTHON_VERSION build argument and check that the resulting interpreter is available to the non-root runtime user.

```dockerfile
# Install Python via uv (fast binary download, not source compilation)
ARG PYTHON_VERSION
RUN test -n "$PYTHON_VERSION" && uv python install "$PYTHON_VERSION" --default
```

**devcontainer.json extensions:**

Add to `customizations.vscode.extensions`:
```json
[
  "ms-python.python",
  "ms-python.vscode-pylance",
  "charliermarsh.ruff"
]
```

Add to `customizations.vscode.settings`:
```json
{
  "python.defaultInterpreterPath": ".venv/bin/python",
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff",
    "editor.codeActionsOnSave": {
      "source.organizeImports": "explicit"
    }
  }
}
```

**postCreateCommand:**
For a uv project with a reviewed `uv.lock`:
```
uv sync --locked
```

---

### Node/TypeScript Projects

**Detection:** `package.json` or `tsconfig.json`

Check that the image provides the Node version and package manager required by the project.

**devcontainer.json extensions:**

Add to `customizations.vscode.extensions`:
```json
[
  "dbaeumer.vscode-eslint",
  "esbenp.prettier-vscode"
]
```

Add to `customizations.vscode.settings`:
```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  }
}
```

**postCreateCommand:**
Use the project’s declared package manager and matching lockfile. Resolve conflicting lockfiles before choosing a command:
- `pnpm-lock.yaml` → `pnpm install --frozen-lockfile`
- `yarn.lock` → `yarn install --immutable` for modern Yarn or `yarn install --frozen-lockfile` for Yarn Classic
- `package-lock.json` → `npm ci`
- No lockfile → leave automatic installation unset until dependency resolution is approved

---

### Rust Projects

**Detection:** `Cargo.toml`

**Merge into `features` if approved:**

```json
{
  "ghcr.io/devcontainers/features/rust:1": {}
}
```

**devcontainer.json extensions:**

Add to `customizations.vscode.extensions`:
```json
[
  "rust-lang.rust-analyzer",
  "tamasfe.even-better-toml"
]
```

Add to `customizations.vscode.settings`:
```json
{
  "[rust]": {
    "editor.defaultFormatter": "rust-lang.rust-analyzer"
  }
}
```

**postCreateCommand:**
If `Cargo.lock` exists, use locked builds:
```
cargo build --locked
```
Without a lockfile, leave automatic dependency resolution unset until authorized.

---

### Go Projects

**Detection:** `go.mod`

**Merge into `features` if approved:**

```json
{
  "ghcr.io/devcontainers/features/go:1": {
    "version": "{{APPROVED_GO_VERSION}}"
  }
}
```

**devcontainer.json extensions:**

Add to `customizations.vscode.extensions`:
```json
[
  "golang.go"
]
```

Add to `customizations.vscode.settings`:
```json
{
  "[go]": {
    "editor.defaultFormatter": "golang.go"
  },
  "go.useLanguageServer": true
}
```

**postCreateCommand:**
```
go mod download
```

---

## Reference Material

For additional guidance, see:
- `references/dockerfile-best-practices.md` - Layer optimization, multi-stage builds, architecture support
- `references/features-vs-dockerfile.md` - When to use devcontainer features vs custom Dockerfile

---

## Adding Persistent Volumes

Pattern for new mounts in `devcontainer.json`:

```json
{
  "mounts": [
    "source={{PROJECT_SLUG}}-<purpose>-${devcontainerId},target=<container-path>,type=volume"
  ]
}
```

Only use the following examples if the container actually has this user and home directory. Avoid persisting credentials and executables. Verify all mounted paths and effective permissions.
- `source={{PROJECT_SLUG}}-cargo-${devcontainerId},target=/home/vscode/.cargo/registry,type=volume` (Rust)
- `source={{PROJECT_SLUG}}-go-${devcontainerId},target=/home/vscode/go/pkg/mod,type=volume` (Go)

---

## Output Files

Write `.devcontainer/devcontainer.json` only after review. Use an approved image or include a Dockerfile when the configuration references one. Preserve existing files. Leave out helper scripts, shell profiles and plugin installation unless their sources and use have been separately reviewed.

---

## Validation Checklist

Before presenting files to the user, verify:

1. All `{{PROJECT_NAME}}` placeholders are replaced with the human-readable name
2. All `{{PROJECT_SLUG}}` placeholders are replaced with the slugified name
3. JSON syntax is valid in `devcontainer.json` (no trailing commas, proper nesting)
4. Only approved language extensions are included. Replace any Go version placeholder using the reviewed toolchain version.
5. Any lifecycle command uses available tools and approved files. Resolve template placeholders while preserving runtime variables such as `${devcontainerId}`.

---

## User Instructions

After generating, inform the user:

1. How to start: "Open in VS Code and select 'Reopen in Container'"
2. Alternative: `devcontainer up --workspace-folder .`
3. CLI helper: The devc self-install helper is absent; do not run that path or claim it is installed

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
