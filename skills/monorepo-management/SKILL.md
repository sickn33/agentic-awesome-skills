---
name: monorepo-management
description: "Build efficient, scalable monorepos that enable code sharing, consistent tooling, and atomic changes across multiple packages and applications."
risk: critical
source: community
date_added: "2026-02-27"
license: MIT
license_source: "https://github.com/rmyndharis/antigravity-skills/blob/a5dc5cf1a5f148e40374cef5d47e7c3b5575fdcf/LICENSE"
license_attribution: "Adapted for AAS from rmyndharis/antigravity-skills (skills/monorepo-management/SKILL.md). The bundled MIT notice includes the updated upstream credits."
---

# Monorepo Management

Build efficient, scalable monorepos that enable code sharing, consistent tooling, and atomic changes across multiple packages and applications.

## Use this skill when

- Setting up new monorepo projects
- Migrating from multi-repo to monorepo
- Optimizing build and test performance
- Managing shared dependencies
- Implementing code sharing strategies
- Setting up CI/CD for monorepos
- Versioning and publishing packages
- Debugging monorepo-specific issues

## Do not use this skill when

- The task is unrelated to monorepo management
- You need a different domain or tool outside this scope

## Instructions

- Identify the existing package manager, lockfile, workspace boundaries and task runner. Keep a planning request read-only. Installation, remote caching, deployment and publication require separate authorization.
- Select the relevant configuration files from the playbook. Preserve existing scripts, check task dependencies and run the affected tests before a wider migration.
- Provide actionable steps and verification.
- If detailed examples are required, open `resources/implementation-playbook.md`.

## Resources

- `resources/implementation-playbook.md` for detailed patterns and examples.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
