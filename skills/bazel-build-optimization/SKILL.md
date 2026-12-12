---
name: bazel-build-optimization
description: "Optimize Bazel builds for large-scale monorepos. Use when configuring Bazel, implementing remote execution, or optimizing build performance for enterprise codebases."
risk: critical
source: community
date_added: "2026-02-27"
---

# Bazel build optimization

## When to Use

Diagnose slow Bazel analysis, an expensive action, unexpected rebuilds or poor cache reuse. Use the same evidence to plan a rule change, workspace migration or remote execution trial. Start with one target that represents the reported delay.

## Prerequisites

Identify the pinned Bazel version, dependency mode, lockfiles, rules, execution and target platforms, CI flags and the exact label under investigation.

## Network and side effects

Even a query can fetch repositories. Builds execute actions and write outputs. Remote execution, caches and event backends can receive code, logs or artifacts.

## Establish a comparable workload

1. Read the effective configuration, including imported rc files and CI overrides. Distinguish Bzlmod from legacy WORKSPACE declarations. Use the project's verified rule versions, compatible toolchains and real archive digests. Avoid copying external repository declarations between Bazel majors.
2. Confirm which tools, archives and generated inputs are already available. Run commands only on a trusted workspace with approved network and execution settings. Keep profiles private because they can contain identifiers and local paths.
3. Record the source revision, enabled features, target set, configuration, runner capacity and starting server and cache state. Keep an initial build, a no-change repeat and a one-file incremental edit separate. Use isolated output bases for comparison and preserve other users' caches.
4. Identify the longest chain of dependent work. Compare loading, analysis, execution, queueing and transfer time. Reducing an action outside the critical path may leave wall time unchanged.

## Inspect the right graph

Assume a trusted workspace already defines `//apps/web:web` and `//libs/utils:utils`. Substitute verified labels. A Bazel package is a directory containing a BUILD file. Its label can refer to a target or file within the package.

```sh
bazel query '//libs/utils:*'
bazel query 'deps(//apps/web:web)' --output=label
bazel query 'rdeps(//..., //libs/utils:utils)' --output=label
bazel query 'tests(rdeps(//..., //libs/utils:utils))'
```

The first command lists a single package. The reverse query identifies consumers within the chosen universe. Verify whether the known web consumer appears. An empty test result can indicate missing dependency edges or tests outside that universe.

```sh
bazel cquery 'deps(//apps/web:web)' --output=label
bazel aquery 'inputs(".*schema[.]json", deps(//apps/web:web))'
```

Use the same configuration flags as the failing build. The configured query helps distinguish branches of a configuration choice. The action query shows actions that declare a matching input. Check input paths, executable, arguments, execution platform and outputs. A package count from `--output=package` cannot measure how many actions ran.

### Map file changes to owners

For each changed file, locate the enclosing package and the actual source or rule labels. Inspect both revisions for renames and deletions. A raw filesystem path from a Git diff cannot be passed blindly into a query expression.

For instance, if `schema.json` belongs to `//libs/utils`, first check its direct consumers in that package, then follow reverse dependencies through the workspace.

```sh
bazel query 'rdeps(//libs/utils:*, //libs/utils:schema.json, 1)'
bazel query 'rdeps(//..., //libs/utils:schema.json)'
```

Account separately for rule implementation files, toolchains, dependency locks and generated inputs. If ownership, history or configuration is incomplete, retain the full required build and test scope.

## Example

A documentation change rebuilds a generated client and every application importing it. Inspect the generator's declared inputs. In this example the schema and documentation share one file group.

```python
# Existing BUILD.bazel fragment
filegroup(
    name = "generator_inputs",
    srcs = glob(["schemas/*.json", "docs/*.md"]),
)
```

Confirm the generator reads only the schemas before separating the inputs. If it embeds the documentation, keep that dependency. Otherwise preserve the public target name and give the documentation consumer a separate group.

```python
# Proposed fragment for a package containing both directories
filegroup(
    name = "generator_inputs",
    srcs = glob(["schemas/*.json"]),
)

filegroup(
    name = "guide_inputs",
    srcs = glob(["docs/*.md"]),
)
```

Review every consumer before changing a shared group. Check that the generated client still reads the complete schema set, that a documentation edit rebuilds the guide alone, and that a schema edit still invalidates the client and dependent tests. Compare output digests with a clean build. Undeclared inputs can produce false cache hits.

## Capture and interpret a profile

Choose unused, private paths outside the source tree. On a version supporting JSON trace profiles, a targeted pair of runs might use the following shape. Verify both variables and their parent directories first.

```sh
bazel build //apps/web:web --profile="${BASE_PROFILE:?choose a new baseline path}"
bazel build //apps/web:web --profile="${REPEAT_PROFILE:?choose a distinct repeat path}"
```

Compare both traces locally. Treat the second run as a repeat, with a warmer server or cache. To compare a proposed change, repeat the same sequence under equivalent starting conditions. Review failures and variance before reporting a difference.

| Signal | Investigation | Guardrail |
| --- | --- | --- |
| Long loading or analysis | Inspect large globs, shared macros and configuration fan-out | Keep required generated sources and platform variants |
| Many reruns after a no-op | Compare declared environment, tool paths, timestamps and status stamping | Remove volatile inputs only when outputs are independent of them |
| Slow critical action | Inspect its input set, tool, memory pressure and queue time | Avoid increasing parallelism while workers are saturated |
| Remote hits with slower builds | Compare queue, upload, download and local execution costs | Keep output verification and trust separation intact |

## Custom rules and remote work

For a custom action, declare every source, tool, runfile and output. Resolve execution tools for the worker platform. For a container builder, include the pinned base image contents or verified input artifact, build context and builder toolchain. A mutable image tag in a string attribute can change without invalidating the cached action.

Before a remote trial, verify the approved endpoint, transport protection, worker image digest, execution constraints, tenant isolation, read and write policies, retention and network egress. Separate trusted writers from untrusted changes. For an approved cache where local results must remain private, a version supporting this option can disable local-result uploads.

```text
build:cache-read --remote_upload_local_results=false
```

This named rc fragment requires explicit selection and existing configuration. It does not prevent all network activity, enforce server permissions or make an untrusted cache safe. Review inherited executor and event-backend settings separately.

## Output

Return the workload, baseline conditions, slow phase, supporting graph or profile evidence, proposed diff, invalidation tests, measured results and recovery plan.

## Limitations

Query results are bounded by the chosen universe and configuration. Profile evidence applies to the measured workload. Report cache state, runtime, graph coverage or remote settings as unknown when unavailable. Never claim a speedup from one warm repeat.

## References

- [Bazel documentation](https://bazel.build/docs)
- [Bazel remote execution](https://bazel.build/docs/remote-execution)
- [rules_js](https://github.com/aspect-build/rules_js)
