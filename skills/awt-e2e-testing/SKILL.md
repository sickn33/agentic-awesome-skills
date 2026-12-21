---
name: awt-e2e-testing
description: "Specify and verify a browser scenario for a configured AI Watch Tester or Playwright runner."
risk: critical
source: "https://github.com/ksgisang/awt-skill"
date_added: "2026-03-16"
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. The upstream project has separate AGPL terms. Earlier material, software and supporting files are outside this declaration."
---

# Awt E2E Testing

## When to Use

Specify and verify a browser scenario for a configured AI Watch Tester or Playwright runner.

## Workflow

1. Define the starting URL, environment, test account or fixture, user action and observable expected result. Isolate checkout, mail and account mutations behind local or approved test fixtures.
2. If AWT is configured, inspect its installed scenario schema and runner help before translating the scenario. Otherwise keep a manual reproduction or use the project's Playwright harness with role and label locators.
3. Verify both the primary result and failure behavior. For a failed run, record the failing assertion, fixture state and available trace or screenshot. Distinguish application failures from missing fixtures and unavailable test environments.

## Example

With an unauthenticated fixture, submit a form with one invalid field. Verify that focus moves to the error and the form stays unsubmitted.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/ksgisang/awt-skill
