---
name: ast-grep-codemods
description: "Search and refactor code structurally with ast-grep (Tree-sitter AST rules). Replace multi-line call sites without corrupting comments or strings, preview diffs first, and verify YAML rules."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-11-30"
author: ShianMike
tags: [ast-grep, tree-sitter, codemod, refactoring, static-analysis]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/d43405ddf8659e59705f99228b2e05371eff276d/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2657. Code and third-party material have separate terms."
---

# ast-grep Codemods

## When to Use

- Migrate deprecated APIs, rename call signatures, or enforce structural lint rules across many files where regex search-and-replace breaks on multi-line arguments, comments, or string literals.
- Author reusable YAML `ast-grep` rules with `pattern`, `fix`, `not`, or `inside` constraints.
- Preview and apply repeatable repository-wide codemods safely with dry-run diffs before writing files.

## Prerequisites

Verify `ast-grep` (`sg` or `ast-grep`) is installed and check its version (`ast-grep --version`), target languages, and git working-tree cleanliness. Keep edits in a clean git branch so codemod diffs can be reviewed and reverted cleanly.

## Author structural patterns instead of regexes

1. Use Tree-sitter metavariables: `$VAR` matches a single AST node (an identifier, expression, or literal), `$$$ARGS` matches zero or more sibling nodes (such as variadic argument lists), and `$_` matches an anonymous node without capturing.
2. When writing YAML rule files (`rule.yml`), **quote any `pattern` or `fix` value that contains `: ` or braces** (for example `fix: "apiClient.request({ url: $URL, options: $OPTS })"`). Unquoted colons inside object literals cause YAML parse errors.
3. Narrow broad matches with relational clauses (`inside`, `has`, `not`) and `constraints` so only genuine call sites match (for example excluding the helper's own definition or test mocks).
4. Inspect ambiguous syntax with `ast-grep run --debug-query=ast -l <lang> -p '<snippet>'` when a pattern fails to match the expected AST node kind.

## Preview, apply, and verify codemods

- Always run a read-only preview first: `ast-grep scan --rule rule.yml <paths>` (or `--json=compact` to audit match counts) and inspect the proposed diff before modifying source files.
- Apply changes only after verifying the preview (`--update-all`, or `-i` for interactive review on risky refactors).
- Follow every applied codemod with the project's formatter, type checker, and test suite. `ast-grep` rewrites syntax structurally; it does not resolve cross-file types or imports automatically unless your rule explicitly handles them.

## Example

> Migrate multi-line `legacyFetch(url, opts)` calls in TypeScript to `apiClient.request({ url, options })` without altering comments or string literals that mention `legacyFetch`.

Run the [worked TypeScript structural rewrite](references/structural-rewrite.md) to verify the quoted YAML rule, dry-run diff output, and `--update-all` result.

## Limitations

- `ast-grep` matches syntax trees per file, not semantic symbol tables or resolved TypeScript/Rust types; a different function with the same local name can match unless constrained by context or import checks.
- Rewritten multi-line expressions may need a follow-up pass from the project formatter (such as Biome, Prettier, or `rustfmt`).

## Safety and Side Effects

Always start with a clean git working tree and run `ast-grep scan` without `--update-all` first. Limit target paths to authorized source directories so generated bundles, vendored dependencies, or fixtures are not rewritten unintentionally.

## Related Skills and Documentation

- For deciding refactor scope, risk tiers, and domain boundaries before editing, see [Repo-Native Refactor](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/repo-native-refactor/SKILL.md).
- For behavior-preservation checklists during cleanup, see [Codebase Cleanup Refactor](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/codebase-cleanup-refactor-clean/SKILL.md).
- See the official [ast-grep documentation](https://ast-grep.github.io/), [rule configuration guide](https://ast-grep.github.io/guide/rule-config.html), and [metavariable reference](https://ast-grep.github.io/guide/pattern-syntax.html).
