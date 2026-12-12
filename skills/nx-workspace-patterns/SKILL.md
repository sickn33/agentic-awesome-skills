---
name: nx-workspace-patterns
description: "Configure and optimize Nx monorepo workspaces. Use when setting up Nx, configuring project boundaries, optimizing build caching, or implementing affected commands."
risk: critical
source: community
date_added: "2026-02-27"
---

# Nx workspace patterns

## When to Use

Trace a missing consumer in affected CI, enforce module boundaries, configure task inputs and outputs, or plan a workspace migration. Start from the repository's actual project graph. Directory names alone cannot determine dependencies.

## Prerequisites

Identify the pinned Nx and plugin versions, package manager, project configuration, CI base and head commits, required checks and a known dependency chain.

## Network and side effects

Nx loads project plugins and tasks can run arbitrary code. Generators and migrations edit files. Remote caching can transfer outputs and terminal logs.

## Inspect the effective configuration

Check the workspace lockfile, `nx.json`, project manifests, plugin inference, named configurations and installed schemas. Older configurations can rely on a custom task runner. Verify compatibility before migrating settings. Use the repository's installed Nx binary on an approved checkout. In the examples `nx` stands for that binary.

```sh
nx report
nx show projects
nx show project web --json
nx show project ui --json
```

Confirm the actual project names, tags, executor, target inputs, outputs and dependencies. Read the resulting configuration after inference and overrides. Look for an alias, package export or generated client that bypasses an expected project dependency.

| Concept | Question to answer |
| --- | --- |
| Project graph | Which projects consume this change, including indirect consumers? |
| Task dependencies | Which tasks must finish before the consumer can run? |
| Cache inputs | Which changes must invalidate a previous result? |
| Outputs | Which files must be restored in a fresh checkout? |

## Example

A workspace has `web → ui → format` and `api → format`. A shared formatter edit must reach both applications. A UI-only edit should reach web without pulling in the API unless an additional dependency exists.

### Enforce both layer and scope

Give each project one layer tag and one scope tag. For instance, a UI library might carry the following project configuration fragment.

```json
{
  "name": "ui",
  "tags": ["type:ui", "scope:web"]
}
```

For an existing ESLint configuration with the matching Nx plugin, adapt these rule options. This fragment assumes all participating projects have tags and the repository already loads the rule.

```json
{
  "@nx/enforce-module-boundaries": [
    "error",
    {
      "depConstraints": [
        {
          "sourceTag": "type:app",
          "onlyDependOnLibsWithTags": ["type:ui", "type:util", "type:data"]
        },
        {
          "sourceTag": "type:ui",
          "onlyDependOnLibsWithTags": ["type:ui", "type:util"]
        },
        {
          "sourceTag": "type:util",
          "onlyDependOnLibsWithTags": ["type:util"]
        },
        {
          "sourceTag": "type:data",
          "onlyDependOnLibsWithTags": ["type:util"]
        },
        {
          "sourceTag": "scope:web",
          "onlyDependOnLibsWithTags": ["scope:web", "scope:shared"]
        },
        {
          "sourceTag": "scope:api",
          "onlyDependOnLibsWithTags": ["scope:api", "scope:shared"]
        },
        {
          "sourceTag": "scope:shared",
          "onlyDependOnLibsWithTags": ["scope:shared"]
        }
      ]
    }
  ]
}
```

Check a permitted `ui → format` import with `format` tagged `type:util` and `scope:shared`. A UI import of a web data project violates the layer rule. An API import of the web UI violates the scope rule. Include both negative cases in lint tests and audit untagged projects separately. If a disallowed import passes, check file inclusion and effective rule configuration before changing tags.

### Declare the task contract

For versions supporting target-level caching, this `nx.json` fragment models an existing build target shared by compatible projects. The sample assumes a root TypeScript configuration and generated outputs outside project roots. Merge it with existing inputs, including any inferred by plugins.

```json
{
  "namedInputs": {
    "sharedConfig": ["{workspaceRoot}/tsconfig.base.json"],
    "default": ["{projectRoot}/**/*", "sharedConfig"]
  },
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["default", "^default"],
      "cache": true
    },
    "e2e": {
      "cache": false
    }
  }
}
```

The dependency build order and the inclusion of dependency files in the computation hash are separate choices. Declare all additional toolchain, environment and generated inputs. Avoid applying one target default to incompatible executors. For a build that really emits `dist/apps/web`, its project-level target can declare the following output fragment.

```json
{
  "targets": {
    "build": {
      "outputs": ["{workspaceRoot}/dist/apps/web"]
    }
  }
}
```

Verify the path against a clean build. Restore into an empty disposable workspace, then check every required artifact. Do not cache a task that publishes, deploys or tests mutable external state.

## Compare affected projects and tasks

Use a verified base and head from the CI event. For pushes, ensure the base includes changes from failed or skipped earlier runs. For PRs, distinguish the contributor head from a synthetic merge commit. The following example expects both variables to contain verified commit IDs and the checkout to match the tested head.

```sh
git rev-parse --verify "${BASE_SHA:?set the validated base}^{commit}"
git rev-parse --verify "${HEAD_SHA:?set the tested head}^{commit}"
git diff --name-status "$BASE_SHA" "$HEAD_SHA"
nx show projects --affected --base="$BASE_SHA" --head="$HEAD_SHA"
```

On an authorized CI runner, after reviewing target definitions, use the same pair for each required affected task. The following example assumes the repository defines all three targets.

```sh
nx affected -t lint test build --base="$BASE_SHA" --head="$HEAD_SHA"
```

An affected project without a requested target may contribute no job. Compare the selected tasks with the required project-by-target matrix and verify tests were actually discovered. Keep full required suites for policy, shared or unknown changes. If either revision is missing, the checkout differs, the graph fails or a known consumer is absent, abandon the optimization and report why.

## Generators, migrations and remote cache

- Preview generators with the installed plugin's dry-run option when supported. Check the resulting name, directory, scope, public exports and test target. Do not infer the final name from a path convention. Confirm a second invocation cannot overwrite a project silently.
- For a migration, preserve local work, choose a compatible pinned target, inspect the generated migration plan and review its effects on manifests, lockfiles, plugins and inferred targets. Compare full build and test coverage before and after each supported step. Preserve a return point.
- Enable remote access only for an approved service and trust boundary. Keep credentials out of configuration and logs. Separate cache writers from untrusted changes and verify that no artifact or terminal output contains private information.

## Output

Return the graph differences, permitted and forbidden imports, target configuration, affected versus required task lists, cache checks and migration rollback point.

## Limitations

Affected selection depends on complete history and a faithful graph. A cache hit alone cannot prove a restored program works. Verify plugin-specific behavior against the installed schemas and record skipped runtime checks.

## References

- [Nx documentation](https://nx.dev/getting-started/intro)
- [Module boundaries](https://nx.dev/core-features/enforce-module-boundaries)
- [Nx Cloud](https://nx.app/)
