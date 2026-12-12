---
name: turborepo-caching
description: "Configure Turborepo for efficient monorepo builds with local and remote caching. Use when setting up Turborepo, optimizing build pipelines, or implementing distributed caching."
risk: critical
source: community
date_added: "2026-02-27"
---

# Turborepo caching

## When to Use

Diagnose stale outputs, unexpected cache misses, missing tasks in CI or a proposed move from local to remote caching. Treat package selection, task ordering, input hashing and artifact restoration as separate problems.

## Prerequisites

Identify the installed Turbo version, lockfile, workspace packages, task scripts, package dependencies, actual output paths and environment values that affect the build.

## Network and side effects

Running tasks executes project scripts and may write build outputs or contact services. Remote cache reads and writes can transfer artifacts and logs.

## Inspect before changing settings

1. Read the root package manager pin, workspace globs, package names, dependency ranges, lockfile and task scripts. Confirm the application declares the packages it imports. An undeclared dependency can be invisible to filters and task ordering.
2. Inspect root and package-level Turbo configuration. Turbo 1 examples use `pipeline`. The examples below use the Turbo 2 `tasks` shape. Match the repository's installed schema and check inherited values before editing.
3. For each task list source files, generated inputs, upstream tasks, toolchain, environment, actual files emitted and any effects outside the package. Mark deployment, publication, mutable service checks and long-running development servers as uncacheable.
4. Inspect the dry-run plan using the approved local binary. In these examples `turbo` means that binary. Keep raw metadata private. An unset or deferred hash leaves the cache decision unresolved.

```sh
turbo run build --dry=json
turbo run test --dry=json --filter='@example/web'
```

Compare the task IDs, dependencies, resolved inputs and outputs. A task missing from the plan suggests a script, workspace, filter or dependency graph problem. A scheduled task that reuses stale content points to missing inputs or outputs.

## Example

Assume `@example/web` depends on `@example/ui`. The UI package compiles to `dist/` and the web package builds to `.next/`. The root TypeScript configuration affects both packages. Tests read the package build and generate a coverage directory.

```json
{
  "globalDependencies": ["tsconfig.base.json"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "@example/web#build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**"],
      "env": ["NEXT_PUBLIC_API_URL"]
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"],
      "env": ["TZ"]
    },
    "lint": {
      "outputs": []
    },
    "test:e2e": {
      "dependsOn": ["build"],
      "cache": false
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

`^build` orders dependency builds before the consumer's build. The plain `build` dependency of `test` is the same package's build. A package-specific task needs its own complete configuration where it overrides the general task. Check the effective dry-run result for web.

A task can cache its logs even with no declared file outputs. If the build writes generated types outside `dist/`, include them or a later type check may fail after restoration. Prefer precise package-relative output globs and keep unrelated tasks from writing the same paths.

### Add a shared input without dropping source files

Explicit `inputs` replace the defaults. For a version supporting `$TURBO_DEFAULT$` and `$TURBO_ROOT$`, this task fragment adds a shared schema while retaining the default package inputs. Use only if this task really consumes the schema.

```json
{
  "inputs": ["$TURBO_DEFAULT$", "$TURBO_ROOT$/contracts/report.json"]
}
```

If a generator creates the schema, declare the owning task, its precise outputs and the consumer's task dependency. A glob matching yesterday's generated file cannot enforce generation order. Avoid excluding Markdown if documentation or application content is compiled from it.

### Predict invalidation

| Change | Expected observation |
| --- | --- |
| No change, same toolchain and environment | Deterministic tasks should be reusable if a trusted cache entry exists. Check restored files as well as status. |
| Edit UI source | UI build and the consuming web build must reflect the change. |
| Change only `NEXT_PUBLIC_API_URL` | Web build must invalidate. An unrelated UI build should remain reusable. |
| Edit root TypeScript configuration | Both builds must reevaluate their inputs. |
| Change a service response outside the graph | A service-dependent end-to-end check must still execute. |

Test the predictions in isolated workspaces with the same revision and controlled inputs. Compare a clean build with a restored build by inspecting required files and downstream behavior. Use a fresh cache namespace for diagnosis when available. Preserve existing caches and avoid forcing writes to a shared remote.

## Scope the graph without losing consumers

Compare these filter shapes with a dry run. The two examples select different directions in the package graph.

```sh
turbo run build --filter='@example/web...' --dry=json
turbo run build --filter='...@example/ui' --dry=json
```

A trailing ellipsis includes dependencies. A leading ellipsis includes dependents. Task dependencies can add prerequisite tasks beyond the filtered package set. For multiple explicit applications, use separate filters.

```sh
turbo run build --filter='@example/web' --filter='@example/docs' --dry=json
```

For revision-based filtering, first verify the CI base exists and is the intended comparison point. A shallow checkout can lack the necessary history. When the base is absent, source ownership is unclear, or shared policies changed, retain the full required checks.

## Remote cache review

- Identify which repository, tenant, environments and contributors may read or publish entries. Restrict write credentials to verified jobs. Do not expose private cache contents or tokens to untrusted PRs.
- Inspect outputs and logs for secrets, source maps and private data. Keep credentials out of configuration, command arguments and diagnostics. An environment value that changes output must be represented in the task's inputs or the task must remain uncached.
- For a self-hosted cache, verify protocol compatibility, authenticated tenant isolation, bounded uploads, path validation, atomic writes, retention and behavior on truncated transfers. Confirm artifact verification with the selected client. Treat restored executable artifacts as trusted only after the required checks pass.
- Check an unavailable cache, a missing artifact and a rejected entry separately. Rebuild from trusted inputs or stop according to policy. Never report a test as freshly executed when only its cached result was restored.

## Output

Return the proposed task graph and config diff, the expected and observed invalidations, restored file checks, trust boundaries, remaining misses and recovery steps.

## Limitations

A dry run shows the planned graph. It cannot establish output completeness, elapsed time or remote access policy. Report measured performance only for comparable targets and cache states. Untracked inputs and external state require explicit handling.

## References

- [Turborepo documentation](https://turbo.build/repo/docs)
- [Caching guide](https://turbo.build/repo/docs/core-concepts/caching)
- [Remote caching](https://turbo.build/repo/docs/core-concepts/remote-caching)
