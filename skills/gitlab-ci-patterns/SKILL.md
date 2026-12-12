---
name: gitlab-ci-patterns
description: "Design or debug GitLab CI jobs, merge request rules, caches, artifacts, protected deployment gates and Terraform plan review."
risk: critical
source: community
date_added: "2026-02-27"
---

# GitLab CI patterns

## When to Use

Diagnose missing or duplicated pipelines, design test and build jobs, pass artifacts across runners, or review the gate between a successful build and an authorized deployment. For pipeline design outside GitLab, use `deployment-pipeline-design`.

## Prerequisites

Identify the GitLab version, CI includes, runner isolation, protected refs and expected pipeline events. Check the project’s required job names.

## Network and side effects

CI runners execute project code. Includes, package installs and artifact uploads can contact services. Keep untrusted jobs isolated and authorize deployments separately.

## Establish the execution boundary

Read the merged configuration, executor details, installed tools and environment rules. Resolve template versions and image digests before trusting them. A runner can execute repository code during checkout, dependency installation and tests. Keep untrusted code on isolated runners without production access, shared writable caches, privileged containers or host sockets.

Write a small event table before editing YAML. Decide which pipeline sources are allowed, which jobs must exist in each pipeline, and which data each job may read or publish. Distinguish rules for creating the pipeline from rules for including individual jobs.

## Example pipeline

This example covers merge requests and pushes to the default branch. It deliberately omits branch-only pushes, tags, scheduled and manually created pipelines. Preserve any additional required paths in the target project. The example assumes an approved runner with a compatible Node.js and npm toolchain, a root lockfile, a lint script, noninteractive tests and a build that emits `dist/index.html`.

```yaml
workflow:
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH'
    - when: never

stages: [check, build, inspect, review]

default:
  before_script:
    - npm ci --ignore-scripts --cache .npm --prefer-offline
  cache:
    key:
      files:
        - package-lock.json
      prefix: npm-downloads
    paths:
      - .npm/
    policy: pull

lint:
  stage: check
  script:
    - npm run lint

test:
  stage: check
  script:
    - npm test

package_site:
  stage: build
  script:
    - npm run build
    - test -s dist/index.html
  artifacts:
    paths:
      - dist/
    expire_in: 1 day

inspect_site:
  stage: inspect
  before_script: []
  cache: []
  needs:
    - job: package_site
      artifacts: true
  script:
    - test -s dist/index.html

review_candidate:
  stage: review
  before_script: []
  cache: []
  rules:
    - if: '$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH && $CI_COMMIT_REF_PROTECTED == "true"'
      when: manual
      allow_failure: false
    - when: never
  script:
    - printf '%s\n' "$CI_COMMIT_SHA"
```

The review job only prints the candidate commit. Blocking manual jobs can pause a pipeline. Verify separately who can start the job, approve the environment or bypass it. A production job needs protected environment policy, artifact verification and an authorized deployment identity.

`npm ci` replaces installed dependencies. Cache only approved package downloads. The example uses a read-only cache and tolerates a cold start. Configure a separate trusted writer only if appropriate. Omit the cache entirely if it may disclose private packages. If dependencies need install scripts, review their prerequisites and side effects before allowing them.

Use job artifacts and `needs` for the actual release input. Avoid relying on a prior runner's disk. Jobs with explicit needs can run before unrelated checks finish, so trace every required dependency through the graph. Match producer and consumer rules. A missing required producer should block promotion.

### Expected behavior

| Event | Jobs and evidence |
| --- | --- |
| Merge request | Lint and test can run together. Both must succeed before packaging. The inspection job reads the transferred artifact. No protected manual job. |
| Push to protected default branch | Same automated checks, then a blocking manual review. No deployment occurs. |
| Build command returns success without the expected file | File check fails. No candidate can advance. |
| Tag or schedule | No pipeline from these example rules. Add a separate reviewed path if one is required. |

## Moving a build between environments

1. Build the image once using a reviewed builder. Record its digest and source revision. Verify the resulting image against the project's scan policy. A mutable tag cannot identify a tested release.
2. Keep publication credentials off untrusted pipelines. Restrict any registry write to its approved repository. Use a short-lived deploy identity scoped to the intended cluster and namespace. Verify the endpoint, CA, context and expected workload before any change.
3. For GitOps, propose the exact digest in the authorized deployment repository and observe reconciliation. For a direct rollout, gate it through the protected environment and serialize changes to the same target. Record the previous revision and recovery conditions.
4. Check workload readiness, service behavior and error rates for the agreed interval. Stop on missing data, a stale approval or an unexpected revision. Reconcile an uncertain write before attempting another deployment.

## Terraform Pipeline

In a project with an existing `terraform/` directory and a pinned Terraform executable on an approved runner, this independent check fits the earlier `check` stage. It skips the example's Node setup and cache.

```yaml
terraform_format:
  stage: check
  before_script: []
  cache: []
  script:
    - terraform fmt -check -recursive terraform/
```

An incorrectly formatted file should fail this job without rewriting the checkout. A formatting pass says nothing about provider validation, authorization or state. Review the infrastructure diff independently.

Next check dependency pins, module sources and the selected workspace. Even validation can download code or start provider plugins. Use an approved environment.

| Stage | Expected evidence | Stop condition |
| --- | --- | --- |
| Validate | Reviewed provider lockfile, module versions and successful configuration validation | Unexpected source, initialization failure or unsupported version |
| Plan | Saved plan tied to the exact commit, backend, workspace and inputs | Unexpected deletion, replacement, privilege change or incomplete plan |
| Review | Authorized reviewer has inspected the intended change and target | Different plan digest, expired approval or missing protection |
| Apply | Authorized protected job consumes the same verified plan and records the actual result | State changed, plan is stale or identity differs |

For example, a plan proposes one resource update. While approval is pending another pipeline changes state. Stop the old job, check current state, generate a fresh plan and obtain review for the new result. Never silently replace the approved plan. A saved Terraform plan may contain sensitive inputs. Restrict artifact access, retention and logs. Keep it out of general caches.

## Keep child pipelines accountable

Suppose frontend and API jobs belong to the same merge gate. A trusted static child definition can split them out. On an instance supporting `strategy: mirror`, the parent can reflect the result of that child. This is an independent fragment for a project that already has the referenced file.

```yaml
component_checks:
  stage: check
  trigger:
    include:
      - local: .gitlab/component-checks.yml
    strategy: mirror
```

The child needs rules that include jobs for the `parent_pipeline` source. Inspect the expanded pipeline for an empty child, an omitted required job and a failing child job. In the last case, the parent trigger must fail and later stages must stay blocked. Check the installed GitLab version and use a supported blocking strategy before relying on this pattern.

## Validation

Use GitLab CI Lint on the intended instance with permission before supplying private configuration. Inspect the merged configuration, include revisions, required jobs, manual behavior and artifacts. Test child-pipeline generation only in an isolated environment and review the generated YAML as executable code. A child failure must reach the required parent status.

## Output

Provide reviewed job definitions, the event matrix, artifact transfer path, blocking conditions, configuration version and unverified assumptions.

## Limitations

Valid YAML cannot establish runner compatibility, access policy, scanner availability or a successful rollout. No registry, cluster or infrastructure change is authorized by this example.
