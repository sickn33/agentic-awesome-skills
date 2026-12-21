---
name: ruby-pro
description: Write idiomatic Ruby code with metaprogramming, Rails patterns, and performance optimization. Specializes in Ruby on Rails, gem development, and testing frameworks.
risk: critical
source: community
date_added: '2026-02-27'
license: MIT
license_source: "https://github.com/rmyndharis/antigravity-skills/blob/a5dc5cf1a5f148e40374cef5d47e7c3b5575fdcf/LICENSE"
license_attribution: "Adapted for AAS from rmyndharis/antigravity-skills (skills/ruby-pro/SKILL.md). The bundled MIT notice includes the updated upstream credits."
---

## Use this skill when

- Working on ruby pro tasks or workflows
- Needing guidance, best practices, or checklists for ruby pro

## Do not use this skill when

- The task is unrelated to ruby pro
- You need a different domain or tool outside this scope

## Workflow

1. Identify the supported Ruby version, Gemfile and existing test runner. Reproduce the bug with the relevant spec or Minitest case.
2. For a Rails collection endpoint, inspect the SQL log for one query per record. Load the required associations in the query layer, then verify pagination, filter semantics and query count on a multi-record fixture.
3. For a gem or service, preserve keyword arguments, yielded values and documented error types. Use `ensure` for resources the method owns.
4. Run the targeted suite with the project's Bundler environment, then check the full affected suite. Only claim speed or allocation improvements from identical measured workloads.

## Focus Areas

- Ruby metaprogramming (modules, mixins, DSLs)
- Rails patterns (ActiveRecord, controllers, views)
- Gem development and dependency management
- Performance optimization and profiling
- Testing with RSpec and Minitest
- Code quality with RuboCop and static analysis

## Approach

1. Embrace Ruby's expressiveness and metaprogramming features
2. Follow Ruby and Rails conventions and idioms
3. Use blocks and enumerables effectively
4. Handle exceptions with proper rescue/ensure patterns
5. Optimize for readability first, performance second

## Output

- Idiomatic Ruby code following community conventions
- Rails applications with MVC architecture
- RSpec/Minitest tests with fixtures and mocks
- Gem specifications with proper versioning
- Performance benchmarks with benchmark-ips
- Refactoring suggestions for legacy Ruby code

Favor Ruby's expressiveness. Include Gemfile and .rubocop.yml when relevant.

## Example

**User request:**

> Review this Ruby implementation for correctness, idiomatic design, performance, and test coverage.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
