---
name: ccc
description: "Semantic code search over the current repo with the ccc CLI: AST chunks, local or cloud embeddings, incremental index. Use for 'search the codebase', 'find code related to', 'update the index'."
category: development
risk: safe
source: "https://github.com/cocoindex-io/cocoindex-code/tree/e1c6636a046cb7cd1ff697ea72eb336043a4a4a6/skills/ccc"
source_repo: cocoindex-io/cocoindex-code
source_type: official
date_added: "2026-12-10"
author: CocoIndex
tags: [code-search, semantic-search, ast, tree-sitter, embeddings, indexing, context-engineering, mcp, cli, claude-code, codex, cursor, opencode, python]
tools: [claude-code, codex, cursor, opencode]
license: "Apache-2.0"
license_source: "https://github.com/cocoindex-io/cocoindex-code/blob/e1c6636a046cb7cd1ff697ea72eb336043a4a4a6/LICENSE"
---

# ccc - Semantic Code Search & Indexing

`ccc` is the CLI for CocoIndex Code, providing semantic search over the current codebase and index management.

## When to Use

- When code search is needed, whether the user asked for it or it is part of completing a task: finding where a concept, behavior or piece of functionality lives in the current codebase, described in words rather than exact code syntax.
- When the codebase changed and the index may be stale (new files, refactors, renamed modules), or at the start of a session: run `ccc index` or `ccc search --refresh`.
- When the user asks about `ccc`, `cocoindex-code` or the codebase index. Trigger phrases: 'search the codebase', 'find code related to', 'update the index', 'ccc', 'cocoindex-code'.
- Not for exact-text or regex matches, which `grep` already handles, and not for code outside the current project.

## Ownership

The agent owns the `ccc` lifecycle for the current project — initialization, indexing, and searching. Do not ask the user to perform these steps; handle them automatically.

- **Initialization**: If `ccc search` or `ccc index` fails with an initialization error (e.g., "Not in an initialized project directory"), run `ccc init` from the project root directory, then `ccc index` to build the index, then retry the original command.
  - Exception: if `ccc index` refuses because the directory holds ccc's user settings directory (usually your home directory), do not run `ccc init` there. Run ccc from inside the project instead, or ask the user which project to use.
  - Exception: if a ccc note says the project in use is that directory (a repo below it has no project of its own), tell the user. Do not run `ccc reset` there yourself: whether it should stay a project is the user's call.
- **Index freshness**: Keep the index up to date by running `ccc index` (or `ccc search --refresh`) when the index may be stale — e.g., at the start of a session, or after making significant code changes (new files, refactors, renamed modules). There is no need to re-index between consecutive searches if no code was changed in between.
- **Installation**: If `ccc` itself is not found (command not found), refer to [management.md](references/management.md) for installation instructions and inform the user.

## Searching the Codebase

To perform a semantic search:

```bash
ccc search <query terms>
```

The query should describe the concept, functionality, or behavior to find, not exact code syntax. For example:

```bash
ccc search database connection pooling
ccc search user authentication flow
ccc search error handling retry logic
```

### Filtering Results

- **By language** (`--lang`, repeatable): restrict results to specific languages.

  ```bash
  ccc search --lang python --lang markdown database schema
  ```

- **By path** (`--path`): restrict results to a glob pattern relative to project root. If omitted, defaults to the current working directory (only results under that subdirectory are returned).

  ```bash
  ccc search --path 'src/api/*' request validation
  ```

### Pagination

Results default to the first page. To retrieve additional results:

```bash
ccc search --offset 5 --limit 5 database schema
```

If all returned results look relevant, use `--offset` to fetch the next page — there are likely more useful matches beyond the first page.

### Working with Search Results

Search results include file paths and line ranges. To explore a result in more detail:

- Use the editor's built-in file reading capabilities (e.g., the `Read` tool) to load the matched file and read lines around the returned range for full context.
- When working in a terminal without a file-reading tool, use `sed -n '<start>,<end>p' <file>` to extract a specific line range.

## Settings

To view or edit embedding model configuration, include/exclude patterns, or language overrides, see [settings.md](references/settings.md).

## Management & Troubleshooting

For installation, initialization, daemon management, troubleshooting, and cleanup commands, see [management.md](references/management.md).

## Limitations

- Needs the `ccc` CLI (`pipx install 'cocoindex-code[full]'` or `uv tool install 'cocoindex-code[full]'`, Python 3.11 or newer). When it is missing, the agent can only point the user to the installation steps in [management.md](references/management.md).
- The first `ccc init` on a machine prompts for the embedding provider and model unless `--litellm-model` is given. The `[full]` extra downloads a local model (about 1 GB of torch and transformers dependencies); the slim install needs a cloud embedding provider and an API key, and code chunks are then sent to that provider.
- `ccc init` and `ccc index` write `.cocoindex_code/` (settings and index) inside the project and add it to `.gitignore`. Switching the embedding model changes the vector dimensions, so `ccc reset && ccc index` is required afterwards.
- `ccc search` covers only the current working directory below the project root unless `--path` widens it, and only the file types in the project's `include_patterns` (see [settings.md](references/settings.md)).
- cocoindex-code sends anonymous usage telemetry through CocoIndex (no code, paths, queries or results); `COCOINDEX_DISABLE_USAGE_TRACKING=1` turns it off.
