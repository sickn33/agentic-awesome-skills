---
name: dependency-upgrade
description: "Plan dependency upgrades across workspaces by tracing resolved versions, checking peer and runtime constraints, testing affected consumers and preserving rollback options."
risk: critical
source: community
date_added: "2026-02-27"
---

# Dependency upgrades

## When to Use

Plan or implement a dependency change when a framework update, compatibility conflict, security advisory or runtime migration affects one or more consumers. For a version inventory alone, stop after inspection and return the evidence.

## Prerequisites

Identify the requested package, consuming workspaces, package manager, lockfiles, runtime range and current revision. Obtain the exact candidate versions.

## Network and side effects

Local inventory can stay offline. Registry requests may expose package names. Installs replace files and can execute package scripts. Review tools before permitting changes.

## Establish a baseline

1. Confirm lockfile ownership. Record local changes and the exact installed and locked versions. Distinguish a stale local installation from a conflict in the lockfile.
2. Locate every path to the dependency. In a trusted npm project, `npm ls --depth=0` shows top-level installations and `npm explain react` explains a package named `react`. For Yarn, use the project's supported `yarn why` invocation. Follow transitive dependencies back to the smallest parent that can accept the fix.
3. Identify the behavior at risk. Capture passing and already-failing baseline checks against the unchanged revision. Include a small fixture for the affected API, import, binary or user flow.
4. Consult versioned release notes, peer ranges, runtime requirements, migration instructions and relevant advisories for the exact candidates. Record uncertain compatibility as unknown. Get approval before sending dependency names or registry metadata to external services.

This guide is self-contained. No separate compatibility files, audit scripts or migration utilities ship with it.

### Inspect without upgrading

In an existing, trusted npm checkout, compare the installed paths and lockfile for the chosen dependency. Replace `react` with the requested package. Offline mode avoids contacting a registry. Treat nonzero status, missing packages or a stale installation as findings to investigate.

```sh
npm ls react --all --offline
npm explain react --offline
git diff -- package.json package-lock.json
git diff --cached -- package.json package-lock.json
```

For example, one plugin may keep an older nested version despite the new top-level dependency. The following local inspection reads a standard npm lockfile with a `packages` map. It lists versions at ordinary install paths without loading the dependency code or printing registry URLs.

```sh
node - react <<'NODE'
const fs = require('node:fs');
const requested = process.argv[2];
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
if (![2, 3].includes(lock.lockfileVersion) || !lock.packages) {
  throw new Error('Review this lockfile format with the project package manager');
}
const suffix = '/node_modules/' + requested;
const rows = Object.entries(lock.packages)
  .filter(([path]) => ('/' + path).endsWith(suffix))
  .map(([path, pkg]) => ({ path, version: pkg.version ?? null, link: !!pkg.link }));
console.log(JSON.stringify(rows, null, 2));
if (!rows.length) process.exitCode = 1;
NODE
```

Two paths with different versions require a consumer-by-consumer review. Equal versions alone do not rule out duplicate instances. Follow links, aliases and workspaces through the resolver. A package absent at ordinary paths may still appear under an alias or another lockfile.

## Build a compatibility matrix

Separate the requested range from the selected version. In npm's ordinary stable-version rules, `^2.3.1` allows updates below 3.0.0, `~2.3.1` below 2.4.0 and `^0.3.1` below 0.4.0. Check prereleases, overrides and package-manager differences against the project's actual resolver. A version range alone cannot establish source compatibility.

For each direct and transitive consumer record its current version, candidate, allowed peer range, required runtime, changed API and evidence source. Identify the overlapping ranges before choosing an order. If a necessary set must move together, test it as one reviewed unit.

## Example

A fictional workspace has a renderer at 2.8.0 and two plugins. The goal is to support renderer 3.1.0.

| Component | Current constraint | Candidate evidence | Decision |
| --- | --- | --- | --- |
| Chart plugin 1.4 | Renderer 2 only | Plugin 1.6 accepts 2 and 3 | Move to 1.6 first and verify against 2.8.0 |
| Export plugin 5 | Renderer 2 only | Plugin 6 requires renderer 3 and a new export option | Upgrade with the renderer and change the option in the same step |
| Reporting app | Uses both plugins | Report preview and export use different paths | Verify both paths and every other workspace sharing the renderer |

If plugin 6 also requires a runtime outside the supported range, stop and present alternatives. A runtime migration changes the scope. A successful install that ignores peer checks leaves the incompatibility unresolved.

For a concrete acceptance test, keep a report fixture with two rows, one blank value and a non-ASCII label. Verify the preview row count, exported field order, blank handling and label encoding. Also test an unsupported option. A DOM snapshot alone cannot establish exported file correctness.

### Specify the migration before touching callers

Suppose plugin 5 accepts a boolean second argument for headings and plugin 6 accepts an options object. A local adapter can preserve the old caller contract during the transition. These fictional signatures describe the exercise.

```js
function exportReport(writeRows, rows, includeHeadings = true) {
  return writeRows(rows, { headings: includeHeadings });
}
```

A focused contract test for the example can use an injected stub.

```js
const assert = require('node:assert/strict');
const rows = [['Málaga', ''], ['Oslo', '3']];
const capture = (values, options) => ({ values, options });
assert.deepEqual(exportReport(capture, rows), {
  values: rows, options: { headings: true }
});
assert.deepEqual(exportReport(capture, rows, false), {
  values: rows, options: { headings: false }
});
```

The second case catches a default that accidentally turns explicit `false` into `true`. The stub checks the handoff only. Compare the actual files from both versions to establish export compatibility.

## Apply one reviewed change at a time

- Use an authorized topic branch or disposable checkout that preserves the user's work. Pin the target version. Change the intended workspace with the repository's existing package manager. Preserve its lockfile format and install settings.
- Inspect new and removed packages, integrity fields, registry hosts, licenses, lifecycle scripts and unrelated lockfile changes. Investigate unexpected churn before proceeding. Keep generated lockfiles under the package manager's control.
- Treat audit fixes, deduplication, interactive upgrades, codemods and manifest rewrites as mutations. Avoid force flags and peer-check bypasses. Review the exact version and source of any migration tool. Prefer a scoped syntax-aware transformation with a preview over global text replacement. Recheck comments, strings and unrelated identifiers.
- Reinstall from the candidate lockfile in a clean, approved environment. npm ci replaces the installed dependency tree. Verify required install scripts and outbound access before enabling them.
- Compare the baseline and candidate using the same runtime and fixtures. Check types, build, unit and integration behavior, relevant error paths and the affected user journey. Include visual comparisons for visible changes and supported platform combinations for native packages.

## Decide and recover

For a security fix, confirm the resolved version on every affected path against the advisory. Report any remaining occurrences separately. For a breaking change, document the old and new calls, a failing example and the smallest migration. A green build can coexist with duplicate runtimes or a broken consumer.

If a checkpoint fails, preserve the diff and redacted logs. Restore only the task-owned changes to manifests, lockfiles, generated files and source adaptations after verifying that no later work would be overwritten. Restore dependencies from the original lockfile in an isolated environment and recheck the baseline. A package downgrade may require a separate data recovery plan.

If requested, propose Renovate or Dependabot updates grouped by compatibility, with a reviewer and bounded open PRs. Keep auto-merge and deployment disabled unless separately approved.

### Keep automated updates reviewable

If the repository uses Dependabot, adapt this example for a single npm root. Check for an existing update entry first. This opens ordinary proposals subject to the project's review policy. It neither authorizes an unattended rollout nor replaces security-update settings.

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule:
      interval: weekly
    open-pull-requests-limit: 3
```

For a project with several lockfiles, account for each managed root. If Renovate already owns a dependency, avoid introducing a second bot that opens competing proposals. Validate the config and review the first proposed diff for scope before extending coverage.

## Output

Return the compatibility matrix, version and lockfile changes, consumer checks, unresolved risks and rollback reference.

## Limitations

Use the repository's configured registry and approved credentials. Missing version history, unavailable platforms or an incomplete lockfile prevent confident compatibility claims. Document those gaps. Never invent audit results or overwrite the user's existing upgrade plan.
