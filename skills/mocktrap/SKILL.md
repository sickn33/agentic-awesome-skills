---
name: mocktrap
description: "Stop AI coding agents from faking green tests. Diff-scoped Rust Tree-sitter AST gate (<75 ms, 0/200 OSS false positives) and opt-in sandboxed --mutate check across Python, TypeScript/JS, Go, and Rust."
category: development
risk: safe
source: self
source_repo: realUdachnik/mocktrap
source_type: self
date_added: "2026-12-20"
author: realUdachnik
tags: [testing, hooks, rust, static-analysis, mutation-testing, quality-gate, sarif]
tools: [claude, cursor, codex, opencode]
license: "MIT"
license_source: "https://github.com/realUdachnik/mocktrap/blob/593ddcca26fb772a77efeeefebf1f4575f1b2f73/LICENSE-MIT"
---

# mocktrap

## Overview

`mocktrap` is a local, single-binary (7.86 MB static Rust `musl`, zero LLM calls, zero network syscalls) Stop-Hook and CI quality gate that prevents AI coding agents from making failing test suites pass by cheating (`@pytest.mark.skip`, `#[ignore]`, `node:test` `{ skip: ... }`, self-mocking the module under test, weakened or tautological assertions, or `NODE_ENV === 'test'` production branches).

## When to Use

Run `mocktrap` before declaring any bugfix, refactor, or test change complete in Python, TypeScript/TSX, JavaScript, Go, or Rust repositories:

- As an automatic Stop-Hook for Claude Code, Codex CLI, Cursor, or OpenCode (`mocktrap init --agent all`).
- Manually on local diffs (`mocktrap check` for <75 ms Layer 1 AST, `mocktrap check --mutate` for sandboxed Layer 2 mutation testing on newly written tests).
- As a pull-request gate in GitHub Actions (`mocktrap check --ci --base origin/main --format sarif`).

## Setup and Commands

```bash
curl -fsSL https://raw.githubusercontent.com/realUdachnik/mocktrap/main/install.sh | sh
mocktrap init --agent all
```

```bash
# Layer 1: fast diff-scoped Tree-sitter AST gate (<75 ms median)
mocktrap check

# Layer 2: isolated sandbox mutation check (never modifies working tree)
mocktrap check --mutate

# Built-in 3 ms verification demo
mocktrap demo
```

## Handling Blocks (Exit Code 2)

When `mocktrap` blocks a diff (exit code `2`) with a file, line, and rule ID (`MT01`-`MT19`):

1. Inspect the reported violation and fix the underlying bug in production code.
2. Never add `mocktrap-allow`, unconditional skips, tautologies, or test-env production branches to bypass the gate.
3. Re-run the test suite and `mocktrap check` until both exit cleanly with code `0`.

## Example

```text
$ mocktrap check
BLOCKED MT09 src/lib.rs:122 - Unconditional Rust #[ignore] added to existing test `rejects_tampered_signature`
```

After removing `#[ignore]` and fixing the underlying verification logic in `src/lib.rs`, `cargo test && mocktrap check` exits `0`.
